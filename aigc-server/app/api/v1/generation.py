import logging
import threading
import time
import json
import tempfile
import os
from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, status
from sqlalchemy.orm import Session

from app.core.database import get_db, SessionLocal
from app.models.user import User
from app.models.asset import Character
from app.models.generation_task import GenerationTask
from app.models.subscription import CreditLog
from app.models.platform_config import PlatformConfig
from app.schemas.generation import CharacterGenRequest, MotionTransferRequest
from app.services.generation_service import get_generation_service
from app.services.user_service import get_user_service
from app.services.asset_service import get_asset_service
from app.utils.pagination import PaginationParams
from app.adapters.runninghub import RunningHubAdapter
from app.utils.ffmpeg import convert_video, get_video_info
from app.api.v1.auth import get_current_user
import requests

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/generation", tags=["生成任务"])

# 任务队列管理器
class MotionTaskQueue:
    """动作迁移任务队列管理器，处理 RunningHub 并发限制"""

    _instance = None
    _lock = threading.Lock()

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._queue_lock = threading.Lock()
            cls._instance._active_polls = {}  # runninghub_task_id -> poll_thread
        return cls._instance

    def has_active_task(self, db: Session) -> bool:
        """检查是否有正在执行的任务"""
        active_task = db.query(GenerationTask).filter(
            GenerationTask.task_type == 'motion_transfer',
            GenerationTask.status == 'processing',
            GenerationTask.runninghub_task_id != None,
            GenerationTask.runninghub_task_id != ''
        ).first()
        return active_task is not None

    def get_next_queued_task(self, db: Session) -> Optional[GenerationTask]:
        """获取下一个排队等待的任务"""
        return db.query(GenerationTask).filter(
            GenerationTask.task_type == 'motion_transfer',
            GenerationTask.status == 'queued'
        ).order_by(GenerationTask.created_at.asc()).first()

    def start_task_processing(self, task_id: str, runninghub_task_id: str, api_key: str):
        """启动任务轮询"""
        poll_thread = threading.Thread(
            target=self._poll_and_process_queue,
            args=(task_id, runninghub_task_id, api_key),
            daemon=True
        )
        poll_thread.start()
        self._active_polls[runninghub_task_id] = poll_thread

    def _poll_and_process_queue(self, task_id: str, runninghub_task_id: str, api_key: str):
        """轮询任务状态，完成后处理队列中的下一个任务"""
        db = SessionLocal()
        try:
            adapter = RunningHubAdapter(api_key=api_key)
            max_polls = 360  # 1小时
            poll_interval = 10  # 10秒

            for i in range(max_polls):
                try:
                    result = adapter.query_task_sync(runninghub_task_id)
                    status = result.get("status", "UNKNOWN")
                    logger.info(f"Poll task {runninghub_task_id}: status={status}")

                    if status == "SUCCESS":
                        task = db.query(GenerationTask).filter(GenerationTask.id == task_id).first()
                        if task:
                            task.status = "completed"
                            task.result_url = result.get("result_url", "")
                            task.completed_at = datetime.utcnow()
                            db.commit()
                            logger.info(f"Task {task_id} completed successfully")

                            # 自动创建作品记录
                            try:
                                from app.models.work import Work
                                from app.services.showcase_service import get_showcase_service

                                # 检查是否已存在作品
                                existing_work = db.query(Work).filter(
                                    Work.generation_task_id == task_id
                                ).first()

                                if not existing_work and task.result_url:
                                    showcase_service = get_showcase_service()
                                    input_params = json.loads(task.input_params) if task.input_params else {}

                                    # 从输入参数提取标签
                                    tags = ["动作迁移"]
                                    if input_params.get("prompt"):
                                        tags.append(input_params.get("prompt")[:20])

                                    work = showcase_service.create_work(
                                        db=db,
                                        user_id=task.user_id,
                                        title=f"动作迁移作品 {task.id[:8]}",
                                        description=input_params.get("prompt", "") or "AI动作迁移生成",
                                        video_url=task.result_url,
                                        cover_url=task.result_url,  # 视频URL作为封面
                                        tags=tags,
                                        category="motion_transfer",
                                        generation_task_id=task.id,
                                        is_public=True,
                                    )
                                    logger.info(f"Created work {work.id} for task {task_id}")
                            except Exception as e:
                                logger.warning(f"Failed to create work for task {task_id}: {e}")
                        break

                    elif status == "FAILED":
                        task = db.query(GenerationTask).filter(GenerationTask.id == task_id).first()
                        if task:
                            task.status = "failed"
                            error_msg = result.get("error_message", "")
                            if not error_msg:
                                failed_reason = result.get("error_message", {})
                                if isinstance(failed_reason, dict):
                                    error_msg = failed_reason.get("exception_message", "RunningHub 任务失败")
                            task.error_message = error_msg
                            task.completed_at = datetime.utcnow()
                            db.commit()
                            logger.error(f"Task {task_id} failed: {error_msg}")
                        break

                    elif status in ("RUNNING", "PENDING"):
                        # 继续等待
                        time.sleep(poll_interval)

                    else:
                        # 未知状态，继续等待
                        logger.warning(f"Unknown status: {status}")
                        time.sleep(poll_interval)

                except Exception as e:
                    logger.error(f"Poll error: {e}")
                    time.sleep(poll_interval)

            # 超时处理
            if i >= max_polls - 1:
                task = db.query(GenerationTask).filter(GenerationTask.id == task_id).first()
                if task and task.status == "processing":
                    task.status = "failed"
                    task.error_message = "任务执行超时（超过1小时）"
                    task.completed_at = datetime.utcnow()
                    db.commit()
                    logger.error(f"Task {task_id} timed out")

            # 清理轮询记录
            if runninghub_task_id in self._active_polls:
                del self._active_polls[runninghub_task_id]

            # 处理队列中的下一个任务
            self._process_next_in_queue(api_key)

        finally:
            db.close()

    def _process_next_in_queue(self, api_key: str):
        """处理队列中的下一个任务"""
        db = SessionLocal()
        try:
            next_task = self.get_next_queued_task(db)
            if next_task:
                logger.info(f"Processing queued task: {next_task.id}")
                self._execute_task(db, next_task, api_key)
        except Exception as e:
            logger.error(f"Error processing queued task: {e}")
        finally:
            db.close()

    def _execute_task(self, db: Session, task: GenerationTask, api_key: str):
        """执行排队的任务"""
        try:
            # 解析输入参数
            input_params = json.loads(task.input_params)
            character_image_url = input_params.get("character_image_url", "")
            motion_video_url = input_params.get("motion_video_url", "")
            prompt = input_params.get("prompt", "")

            adapter = RunningHubAdapter(api_key=api_key)

            # 下载人物图片
            logger.info(f"Downloading character image for queued task {task.id}")
            img_resp = requests.get(character_image_url, timeout=120)
            img_bytes = img_resp.content

            # 下载动作视频
            logger.info(f"Downloading motion video for queued task {task.id}")
            vid_resp = requests.get(motion_video_url, timeout=120)
            vid_bytes = vid_resp.content

            # 转码视频为 H.264
            vid_bytes = self._transcode_video(vid_bytes)

            # 上传到 RunningHub
            img_filename = adapter.upload_file_sync(img_bytes, "character.jpg")
            vid_filename = adapter.upload_file_sync(vid_bytes, "motion.mp4")

            # 提交任务
            runninghub_task_id = adapter.transfer_motion_sync(
                character_image_url=img_filename,
                motion_video_url=vid_filename,
                prompt=prompt or "",
            )

            # 更新任务状态
            task.runninghub_task_id = runninghub_task_id
            task.status = "processing"
            task.started_at = datetime.utcnow()
            db.commit()

            # 启动轮询
            self.start_task_processing(task.id, runninghub_task_id, api_key)
            logger.info(f"Queued task {task.id} submitted, runninghub_task_id={runninghub_task_id}")

        except Exception as e:
            logger.error(f"Failed to execute queued task {task.id}: {e}")
            task.status = "failed"
            task.error_message = str(e)
            task.completed_at = datetime.utcnow()
            db.commit()

            # 退还积分
            self._refund_credits(task)

            # 继续处理下一个任务
            self._process_next_in_queue(api_key)

    def _transcode_video(self, vid_bytes: bytes) -> bytes:
        """转码视频为 H.264"""
        try:
            with tempfile.NamedTemporaryFile(suffix="_input.mp4", delete=False) as tmp_in:
                tmp_in.write(vid_bytes)
                tmp_in_path = tmp_in.name

            try:
                video_info = get_video_info(tmp_in_path)
                original_codec = video_info.get("video_codec", "unknown")
                logger.info(f"Original codec: {original_codec}")

                # 如果已经是 H.264，不需要转码
                if original_codec == "h264":
                    os.unlink(tmp_in_path)
                    return vid_bytes
            except Exception:
                pass

            with tempfile.NamedTemporaryFile(suffix="_output.mp4", delete=False) as tmp_out:
                tmp_out_path = tmp_out.name

            convert_video(tmp_in_path, tmp_out_path, params={"codec": "libx264", "crf": 23})

            with open(tmp_out_path, "rb") as f:
                transcoded_bytes = f.read()

            os.unlink(tmp_in_path)
            os.unlink(tmp_out_path)

            logger.info(f"Video transcoded to H.264: {len(transcoded_bytes)} bytes")
            return transcoded_bytes

        except Exception as e:
            logger.warning(f"Video transcoding failed: {e}, using original")
            return vid_bytes

    def _refund_credits(self, task: GenerationTask):
        """退还积分"""
        db = SessionLocal()
        try:
            user_service = get_user_service()
            user_service.refund_credits(
                db=db,
                user_id=task.user_id,
                amount=task.credits_cost,
                ref_type="motion_transfer_refund",
                ref_id=task.id,
                description="动作迁移任务失败，退还积分",
            )
        except Exception as e:
            logger.error(f"Failed to refund credits: {e}")
        finally:
            db.close()


# 获取队列管理器实例
task_queue = MotionTaskQueue()


@router.post("/character", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_character_gen(
    data: CharacterGenRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """创建文生图任务"""
    generation_service = get_generation_service()
    user_service = get_user_service()

    try:
        user_service.consume_credits(
            db=db,
            user_id=current_user.id,
            amount=10,
            ref_type="character_gen",
            ref_id="",
            description="文生图任务",
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    try:
        task = generation_service.create_character_gen_task(
            db=db,
            user_id=current_user.id,
            prompt=data.prompt,
            reference_images=data.reference_images,
            style=data.style,
            aspect_ratio=data.aspect_ratio,
            character_id=data.character_id,
        )

        latest_log = (
            db.query(CreditLog)
            .filter(
                CreditLog.user_id == current_user.id,
                CreditLog.ref_type == "character_gen",
                CreditLog.ref_id == "",
            )
            .order_by(CreditLog.created_at.desc())
            .first()
        )
        if latest_log:
            latest_log.ref_id = task.id
            db.commit()

        return {
            "code": 200,
            "message": "任务创建成功",
            "data": {
                "id": task.id,
                "task_type": task.task_type,
                "status": task.status,
                "credits_cost": task.credits_cost,
                "created_at": task.created_at.isoformat(),
            },
        }
    except Exception as e:
        try:
            user_service.refund_credits(
                db=db,
                user_id=current_user.id,
                amount=10,
                ref_type="character_gen_refund",
                ref_id="",
                description="文生图任务创建失败，退还积分",
            )
        except Exception:
            logger.error("Failed to refund credits")

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"创建任务失败: {str(e)}",
        )


@router.get("/character/{task_id}", response_model=dict)
def get_character_task(
    task_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """查询文生图任务状态"""
    generation_service = get_generation_service()
    task = generation_service.get_user_task(db=db, task_id=task_id, user_id=current_user.id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="任务不存在")

    return {
        "code": 200,
        "message": "success",
        "data": {
            "id": task.id,
            "task_type": task.task_type,
            "status": task.status,
            "input_params": task.input_params,
            "result_url": task.result_url,
            "result_thumbnail": task.result_thumbnail,
            "error_message": task.error_message,
            "credits_cost": task.credits_cost,
            "runninghub_task_id": task.runninghub_task_id,
            "started_at": task.started_at.isoformat() if task.started_at else None,
            "completed_at": task.completed_at.isoformat() if task.completed_at else None,
            "created_at": task.created_at.isoformat(),
        },
    }


@router.get("/tasks", response_model=dict)
def list_generation_tasks(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    task_type: str | None = Query(None),
    task_status: str | None = Query(None, alias="status"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """任务列表"""
    generation_service = get_generation_service()
    params = PaginationParams(page=page, page_size=page_size)

    tasks, total = generation_service.list_tasks(
        db=db,
        user_id=current_user.id,
        task_type=task_type,
        status=task_status,
        params=params,
    )

    return {
        "code": 200,
        "message": "success",
        "data": {
            "items": [
                {
                    "id": t.id,
                    "task_type": t.task_type,
                    "status": t.status,
                    "result_url": t.result_url,
                    "result_thumbnail": t.result_thumbnail,
                    "error_message": t.error_message,
                    "credits_cost": t.credits_cost,
                    "created_at": t.created_at.isoformat(),
                    "completed_at": t.completed_at.isoformat() if t.completed_at else None,
                }
                for t in tasks
            ],
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        },
    }


@router.post("/motion", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_motion_transfer(
    data: MotionTransferRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """创建动作迁移任务 - 支持队列"""
    generation_service = get_generation_service()
    user_service = get_user_service()

    # 验证参数
    if not data.character_id and not data.character_image_url:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="需要提供 character_id 或 character_image_url"
        )
    if not data.motion_video_url:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="需要提供 motion_video_url"
        )

    # 获取人物图片 URL
    character_image_url = data.character_image_url
    if data.character_id and not character_image_url:
        character = db.query(Character).filter(Character.id == data.character_id).first()
        if not character:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="人物不存在")
        ref_images = json.loads(character.reference_images) if character.reference_images else []
        if ref_images and len(ref_images) > 0:
            character_image_url = ref_images[0]
        elif character.thumbnail_url:
            character_image_url = character.thumbnail_url
        else:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="该人物没有可用的图片")

    # 将相对路径转换为完整URL
    if character_image_url and character_image_url.startswith("/uploads/"):
        character_image_url = f"http://localhost:8000{character_image_url}"

    # 扣除积分
    try:
        user_service.consume_credits(
            db=db,
            user_id=current_user.id,
            amount=20,
            ref_type="motion_transfer",
            ref_id="",
            description="动作迁移任务",
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    # 创建任务记录
    task = generation_service.create_motion_transfer_task(
        db=db,
        user_id=current_user.id,
        character_image_url=character_image_url,
        motion_video_url=data.motion_video_url,
        prompt=data.prompt,
        character_id=data.character_id,
    )

    # 更新积分日志的 ref_id
    latest_log = (
        db.query(CreditLog)
        .filter(
            CreditLog.user_id == current_user.id,
            CreditLog.ref_type == "motion_transfer",
            CreditLog.ref_id == "",
        )
        .order_by(CreditLog.created_at.desc())
        .first()
    )
    if latest_log:
        latest_log.ref_id = task.id
        db.commit()

    # 获取 API Key
    platform_config = db.query(PlatformConfig).filter(
        PlatformConfig.provider == "runninghub",
        PlatformConfig.is_active == "true"
    ).first()
    api_key = (platform_config.api_key or "").strip() if platform_config else None

    if not api_key:
        task.status = "failed"
        task.error_message = "RunningHub API Key 未配置"
        task.completed_at = datetime.utcnow()
        db.commit()
        raise HTTPException(status_code=400, detail="RunningHub API Key 未配置")

    try:
        # 检查是否有正在执行的任务
        if task_queue.has_active_task(db):
            # 加入队列等待
            task.status = "queued"
            db.commit()
            logger.info(f"Task {task.id} added to queue (another task is processing)")

            return {
                "code": 200,
                "message": "任务已加入队列，等待执行",
                "data": {
                    "id": task.id,
                    "task_type": task.task_type,
                    "status": task.status,
                    "credits_cost": task.credits_cost,
                    "queue_position": db.query(GenerationTask).filter(
                        GenerationTask.task_type == 'motion_transfer',
                        GenerationTask.status == 'queued',
                        GenerationTask.created_at <= task.created_at
                    ).count(),
                    "created_at": task.created_at.isoformat(),
                },
            }

        # 立即执行
        task.status = "pending"
        db.commit()

        # 下载文件
        logger.info(f"Step 1: Downloading character image from {character_image_url}")
        img_resp = requests.get(character_image_url, timeout=120)
        img_bytes = img_resp.content
        logger.info(f"Character image downloaded: {len(img_bytes)} bytes")

        logger.info(f"Step 2: Downloading motion video from {data.motion_video_url}")
        vid_resp = requests.get(data.motion_video_url, timeout=120)
        vid_bytes = vid_resp.content
        logger.info(f"Motion video downloaded: {len(vid_bytes)} bytes")

        # 转码视频
        vid_bytes = task_queue._transcode_video(vid_bytes)

        # 上传到 RunningHub
        adapter = RunningHubAdapter(api_key=api_key)
        logger.info("Step 3: Uploading character image to RunningHub...")
        img_filename = adapter.upload_file_sync(img_bytes, "character.jpg")
        logger.info(f"Character image uploaded: {img_filename}")

        logger.info("Step 4: Uploading motion video to RunningHub...")
        vid_filename = adapter.upload_file_sync(vid_bytes, "motion.mp4")
        logger.info(f"Motion video uploaded: {vid_filename}")

        # 提交任务
        logger.info("Step 5: Submitting motion transfer task...")
        runninghub_task_id = adapter.transfer_motion_sync(
            character_image_url=img_filename,
            motion_video_url=vid_filename,
            prompt=data.prompt or "",
        )
        logger.info(f"Task submitted: {runninghub_task_id}")

        # 更新任务状态
        task.runninghub_task_id = runninghub_task_id
        task.status = "processing"
        task.started_at = datetime.utcnow()
        db.commit()

        # 启动后台轮询
        task_queue.start_task_processing(task.id, runninghub_task_id, api_key)

        return {
            "code": 200,
            "message": "任务已提交，正在处理",
            "data": {
                "id": task.id,
                "task_type": task.task_type,
                "status": task.status,
                "runninghub_task_id": runninghub_task_id,
                "credits_cost": task.credits_cost,
                "created_at": task.created_at.isoformat(),
            },
        }

    except Exception as e:
        logger.error(f"Motion transfer failed: {e}")
        task.status = "failed"
        task.error_message = str(e)
        task.completed_at = datetime.utcnow()
        db.commit()

        # 退还积分
        try:
            user_service.refund_credits(
                db=db,
                user_id=current_user.id,
                amount=20,
                ref_type="motion_transfer_refund",
                ref_id=task.id,
                description="动作迁移任务失败，退还积分",
            )
        except Exception:
            logger.error("Failed to refund credits")

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"任务执行失败: {str(e)}",
        )


@router.get("/motion/active", response_model=dict)
def get_active_motion_tasks(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """查看当前正在执行的动作迁移任务"""
    tasks = db.query(GenerationTask).filter(
        GenerationTask.user_id == current_user.id,
        GenerationTask.task_type == 'motion_transfer',
        GenerationTask.status.in_(['processing', 'queued'])
    ).order_by(GenerationTask.created_at.desc()).all()

    # 获取 API Key 用于查询 RunningHub 状态
    platform_config = db.query(PlatformConfig).filter(
        PlatformConfig.provider == "runninghub",
        PlatformConfig.is_active == "true"
    ).first()
    api_key = (platform_config.api_key or "").strip() if platform_config else None

    active_tasks = []
    for task in tasks:
        task_info = {
            "id": task.id,
            "status": task.status,
            "runninghub_task_id": task.runninghub_task_id,
            "created_at": task.created_at.isoformat(),
            "started_at": task.started_at.isoformat() if task.started_at else None,
        }

        # 如果有 runninghub_task_id，查询实时状态
        if task.runninghub_task_id and api_key:
            try:
                adapter = RunningHubAdapter(api_key=api_key)
                result = adapter.query_task_sync(task.runninghub_task_id)
                task_info["runninghub_status"] = result.get("status", "UNKNOWN")
                task_info["runninghub_progress"] = result.get("progress", 0)
            except Exception as e:
                task_info["runninghub_status"] = "QUERY_FAILED"
                task_info["runninghub_error"] = str(e)

        active_tasks.append(task_info)

    return {
        "code": 200,
        "message": "success",
        "data": {
            "active_count": len(active_tasks),
            "active_tasks": active_tasks,
            "queue_count": len([t for t in tasks if t.status == 'queued']),
            "processing_count": len([t for t in tasks if t.status == 'processing']),
        },
    }


@router.post("/motion/resume-polling", response_model=dict)
def resume_motion_polling(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """恢复轮询所有正在执行的任务（用于系统重启后）"""
    # 获取 API Key
    platform_config = db.query(PlatformConfig).filter(
        PlatformConfig.provider == "runninghub",
        PlatformConfig.is_active == "true"
    ).first()
    api_key = (platform_config.api_key or "").strip() if platform_config else None

    if not api_key:
        raise HTTPException(status_code=400, detail="RunningHub API Key 未配置")

    # 查找所有有 runninghub_task_id 的 processing 任务
    tasks = db.query(GenerationTask).filter(
        GenerationTask.task_type == 'motion_transfer',
        GenerationTask.status == 'processing',
        GenerationTask.runninghub_task_id != None,
        GenerationTask.runninghub_task_id != ''
    ).all()

    resumed_count = 0
    for task in tasks:
        # 检查是否已经有轮询线程
        if task.runninghub_task_id not in task_queue._active_polls:
            task_queue.start_task_processing(task.id, task.runninghub_task_id, api_key)
            resumed_count += 1
            logger.info(f"Resumed polling for task {task.id}, runninghub_task_id={task.runninghub_task_id}")

    return {
        "code": 200,
        "message": f"已恢复 {resumed_count} 个任务的轮询",
        "data": {
            "resumed_count": resumed_count,
            "total_processing_tasks": len(tasks),
        },
    }


@router.post("/motion/sync-status/{task_id}", response_model=dict)
def sync_motion_task_status(
    task_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """手动同步单个任务的 RunningHub 状态"""
    generation_service = get_generation_service()
    task = generation_service.get_user_task(db=db, task_id=task_id, user_id=current_user.id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="任务不存在")

    if not task.runninghub_task_id:
        raise HTTPException(status_code=400, detail="该任务没有 RunningHub 任务ID")

    # 获取 API Key
    platform_config = db.query(PlatformConfig).filter(
        PlatformConfig.provider == "runninghub",
        PlatformConfig.is_active == "true"
    ).first()
    api_key = (platform_config.api_key or "").strip() if platform_config else None

    if not api_key:
        raise HTTPException(status_code=400, detail="RunningHub API Key 未配置")

    # 查询 RunningHub 状态
    adapter = RunningHubAdapter(api_key=api_key)
    result = adapter.query_task_sync(task.runninghub_task_id)
    rh_status = result.get("status", "UNKNOWN")

    # 更新本地状态
    old_status = task.status
    if rh_status == "SUCCESS":
        task.status = "completed"
        task.result_url = result.get("result_url", "")
        task.completed_at = datetime.utcnow()
    elif rh_status == "FAILED":
        task.status = "failed"
        error_msg = result.get("error_message", "RunningHub 任务失败")
        task.error_message = error_msg
        task.completed_at = datetime.utcnow()
        # 退还积分
        try:
            user_service = get_user_service()
            user_service.refund_credits(
                db=db,
                user_id=task.user_id,
                amount=task.credits_cost,
                ref_type="motion_transfer_refund",
                ref_id=task.id,
                description="动作迁移任务失败，退还积分",
            )
        except Exception:
            logger.error("Failed to refund credits")

    db.commit()

    return {
        "code": 200,
        "message": "状态已同步",
        "data": {
            "id": task.id,
            "old_status": old_status,
            "new_status": task.status,
            "runninghub_status": rh_status,
            "runninghub_task_id": task.runninghub_task_id,
            "result_url": task.result_url if task.status == "completed" else None,
            "error_message": task.error_message if task.status == "failed" else None,
        },
    }


@router.get("/motion/{task_id}", response_model=dict)
def get_motion_task(
    task_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """查询动作迁移任务状态"""
    generation_service = get_generation_service()
    task = generation_service.get_user_task(db=db, task_id=task_id, user_id=current_user.id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="任务不存在")

    # 计算队列位置（如果是 queued 状态）
    queue_position = None
    if task.status == "queued":
        queue_position = db.query(GenerationTask).filter(
            GenerationTask.task_type == 'motion_transfer',
            GenerationTask.status == 'queued',
            GenerationTask.created_at <= task.created_at
        ).count()

    return {
        "code": 200,
        "message": "success",
        "data": {
            "id": task.id,
            "task_type": task.task_type,
            "status": task.status,
            "input_params": task.input_params,
            "result_url": task.result_url,
            "result_thumbnail": task.result_thumbnail,
            "error_message": task.error_message,
            "credits_cost": task.credits_cost,
            "runninghub_task_id": task.runninghub_task_id,
            "started_at": task.started_at.isoformat() if task.started_at else None,
            "completed_at": task.completed_at.isoformat() if task.completed_at else None,
            "created_at": task.created_at.isoformat(),
            "queue_position": queue_position,
        },
    }


@router.post("/upload-ref", response_model=dict)
async def upload_reference(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """上传参考图/动作视频"""
    contents = await file.read()
    if len(contents) > 50 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="文件大小超过限制 (50MB)",
        )

    asset_service = get_asset_service()
    content_type = file.content_type or "application/octet-stream"

    try:
        result = asset_service.upload_file(
            file_bytes=contents,
            filename=file.filename or "unknown",
            content_type=content_type,
        )
        return {
            "code": 200,
            "message": "上传成功",
            "data": result,
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"文件上传失败: {str(e)}",
        )


@router.get("/test-network", response_model=dict)
def test_network(db: Session = Depends(get_db)):
    """测试网络连接"""
    import httpx
    results = {}

    try:
        client = httpx.Client(timeout=10)
        resp = client.get("https://www.runninghub.cn")
        results["runninghub_status"] = resp.status_code
        results["runninghub_success"] = True
    except Exception as e:
        results["runninghub_error"] = str(e)
        results["runninghub_success"] = False

    try:
        client = httpx.Client(timeout=10)
        resp = client.get("http://localhost:8000/docs")
        results["localhost_status"] = resp.status_code
        results["localhost_success"] = True
    except Exception as e:
        results["localhost_error"] = str(e)
        results["localhost_success"] = False

    try:
        platform_config = db.query(PlatformConfig).filter(
            PlatformConfig.provider == "runninghub",
            PlatformConfig.is_active == "true"
        ).first()
        api_key = (platform_config.api_key or "").strip() if platform_config else None

        if api_key:
            adapter = RunningHubAdapter(api_key=api_key)
            test_bytes = b"test content"
            filename = adapter.upload_file_sync(test_bytes, "test.txt")
            results["upload_success"] = True
            results["upload_filename"] = filename
        else:
            results["upload_error"] = "No API key"
    except Exception as e:
        results["upload_error"] = str(e)
        results["upload_success"] = False

    return {"code": 200, "data": results}


# 保留旧函数名供其他模块引用
def poll_runninghub_task(task_id: str, runninghub_task_id: str, api_key: str):
    """旧版轮询函数，现已由队列管理器处理"""
    task_queue._poll_and_process_queue(task_id, runninghub_task_id, api_key)