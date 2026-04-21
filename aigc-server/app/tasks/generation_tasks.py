import json
import logging
import time
from datetime import datetime

from huey import crontab

from app.tasks.huey_app import huey
from app.core.database import SessionLocal
from app.models.generation_task import GenerationTask
from app.models.platform_config import PlatformConfig
from app.models.api_config import ApiConfig
from app.adapters.runninghub import RunningHubAdapter
from app.utils.storage import MinIOStorage
from app.utils.security import verify_token

logger = logging.getLogger(__name__)

# 轮询间隔（秒）
POLL_INTERVAL = 10
# 最大轮询次数
MAX_POLL_COUNT = 360  # 1小时


def _update_api_config_stats(
    db: SessionLocal,
    api_config_id: str | None,
    success: bool,
    response_time_ms: int = 0,
) -> None:
    """更新 API 配置的统计数据"""
    if not api_config_id:
        return

    api_config = db.query(ApiConfig).filter(ApiConfig.id == api_config_id).first()
    if not api_config:
        return

    if success:
        api_config.success_count += 1
    else:
        api_config.fail_count += 1

    # 更新平均响应时间
    total_calls = api_config.success_count + api_config.fail_count
    if total_calls > 0 and response_time_ms > 0:
        # 计算新的平均值
        current_avg = api_config.avg_response_ms
        new_avg = int((current_avg * (total_calls - 1) + response_time_ms) / total_calls)
        api_config.avg_response_ms = new_avg

    db.commit()


@huey.task()
def poll_generation_task(task_id: str) -> dict:
    """
    轮询 RunningHub 任务状态，完成后下载结果存入 MinIO
    """
    db = SessionLocal()
    try:
        task = db.query(GenerationTask).filter(GenerationTask.id == task_id).first()
        if not task:
            logger.error(f"Generation task not found: {task_id}")
            return {"success": False, "error": "Task not found"}

        if not task.runninghub_task_id:
            logger.error(f"No runninghub_task_id for task: {task_id}")
            return {"success": False, "error": "No runninghub task ID"}

        # 从平台配置获取 API Key
        platform_config = db.query(PlatformConfig).filter(
            PlatformConfig.provider == "runninghub",
            PlatformConfig.is_active == "true"
        ).first()
        api_key = platform_config.api_key if platform_config and platform_config.api_key else None

        logger.info(f"Retrieved API Key for task {task_id}: {api_key[:10] if api_key else 'None'}...")

        if not api_key:
            task.status = "failed"
            task.error_message = "RunningHub API Key not configured. Please configure it in Platform Config."
            task.completed_at = datetime.utcnow()
            db.commit()
            return {"success": False, "error": "API Key not configured"}

        adapter = RunningHubAdapter(api_key=api_key)
        storage = MinIOStorage()

        # 记录开始时间（用于计算响应时间）
        start_time = datetime.utcnow()

        # 更新状态为处理中
        task.status = "processing"
        task.started_at = start_time
        db.commit()

        # 轮询任务状态（使用同步方法）
        for poll_count in range(MAX_POLL_COUNT):
            try:
                result = adapter.query_task_sync(task.runninghub_task_id)
                status = result.get("status", "UNKNOWN")

                logger.info(
                    f"Polling task {task_id}, runninghub status: {status}, "
                    f"poll_count: {poll_count + 1}"
                )

                if status == "SUCCESS":
                    # 计算响应时间
                    end_time = datetime.utcnow()
                    response_time_ms = int((end_time - start_time).total_seconds() * 1000)

                    # 任务成功 - 直接使用返回的 result_url
                    result_url = result.get("result_url", "")

                    if result_url:
                        # 下载结果并上传到 MinIO
                        try:
                            file_bytes = _download_file_sync(result_url)
                            object_name = f"generations/{task_id}/{result_url.split('/')[-1]}"
                            stored_url = storage.upload_file(
                                file_bytes=file_bytes,
                                object_name=object_name,
                                content_type="image/png",
                            )
                            task.result_url = stored_url
                        except Exception as e:
                            logger.error(f"Failed to download/upload result: {e}")
                            # 如果上传失败，直接使用原始 URL
                            task.result_url = result_url

                    task.status = "completed"
                    task.completed_at = end_time
                    db.commit()

                    # 更新 API 配置统计数据
                    _update_api_config_stats(db, task.api_config_id, success=True, response_time_ms=response_time_ms)

                    logger.info(f"Task {task_id} completed successfully, result_url={task.result_url}, response_time={response_time_ms}ms")
                    return {"success": True, "result_url": task.result_url}

                elif status == "FAILED":
                    # 计算响应时间
                    end_time = datetime.utcnow()
                    response_time_ms = int((end_time - start_time).total_seconds() * 1000)

                    task.status = "failed"
                    task.error_message = result.get("error_message", "RunningHub task failed")
                    task.completed_at = end_time
                    db.commit()

                    # 更新 API 配置统计数据
                    _update_api_config_stats(db, task.api_config_id, success=False, response_time_ms=response_time_ms)

                    logger.error(f"Task {task_id} failed: {task.error_message}")
                    return {"success": False, "error": task.error_message}

                # 任务仍在处理中，等待后继续轮询
                time.sleep(POLL_INTERVAL)

            except Exception as e:
                logger.error(f"Error polling task {task_id}: {e}")
                time.sleep(POLL_INTERVAL)

        # 超时
        task.status = "failed"
        task.error_message = "Task polling timeout"
        task.completed_at = datetime.utcnow()
        db.commit()

        return {"success": False, "error": "Polling timeout"}

    except Exception as e:
        logger.error(f"Unexpected error in poll_generation_task: {e}")
        return {"success": False, "error": str(e)}
    finally:
        db.close()


@huey.task()
def process_character_generation(task_id: str) -> dict:
    """
    完整的文生图处理流程：
    1. 从数据库读取任务参数
    2. 调用 RunningHub API 提交任务
    3. 启动轮询任务
    """
    db = SessionLocal()
    try:
        task = db.query(GenerationTask).filter(GenerationTask.id == task_id).first()
        if not task:
            logger.error(f"Generation task not found: {task_id}")
            return {"success": False, "error": "Task not found"}

        if task.status not in ("pending",):
            logger.warning(f"Task {task_id} is not in pending state: {task.status}")
            return {"success": False, "error": f"Task status is {task.status}"}

        # 从平台配置获取 API Key
        platform_config = db.query(PlatformConfig).filter(
            PlatformConfig.provider == "runninghub",
            PlatformConfig.is_active == "true"
        ).first()
        api_key = platform_config.api_key if platform_config and platform_config.api_key else None

        logger.info(f"Retrieved API Key for task {task_id}: {api_key[:10] if api_key else 'None'}...")

        if not api_key:
            task.status = "failed"
            task.error_message = "RunningHub API Key not configured. Please configure it in Platform Config."
            task.completed_at = datetime.utcnow()
            db.commit()
            return {"success": False, "error": "API Key not configured"}

        adapter = RunningHubAdapter(api_key=api_key)
        input_params = json.loads(task.input_params)

        # 提交任务到 RunningHub（使用同步方法）
        try:
            runninghub_task_id = adapter.generate_character_sync(
                prompt=input_params.get("prompt", ""),
                reference_images=input_params.get("reference_images", []),
                style=input_params.get("style", "realistic"),
                aspect_ratio=input_params.get("aspect_ratio", "1:1"),
            )
        except Exception as e:
            task.status = "failed"
            task.error_message = f"Failed to submit to RunningHub: {str(e)}"
            task.completed_at = datetime.utcnow()
            db.commit()
            return {"success": False, "error": str(e)}

        # 保存 RunningHub 任务 ID
        task.runninghub_task_id = runninghub_task_id
        task.status = "processing"
        task.started_at = datetime.utcnow()
        db.commit()

        # 启动轮询
        poll_generation_task(task_id)

        return {"success": True, "runninghub_task_id": runninghub_task_id}

    except Exception as e:
        logger.error(f"Unexpected error in process_character_generation: {e}")
        return {"success": False, "error": str(e)}
    finally:
        db.close()


@huey.task()
def process_motion_transfer(task_id: str) -> dict:
    """
    完整的动作迁移处理流程：
    1. 从数据库读取任务参数
    2. 上传文件到 RunningHub（如果需要）
    3. 调用 RunningHub API 提交任务
    4. 启动轮询任务
    """
    db = SessionLocal()
    try:
        task = db.query(GenerationTask).filter(GenerationTask.id == task_id).first()
        if not task:
            logger.error(f"Generation task not found: {task_id}")
            return {"success": False, "error": "Task not found"}

        if task.status not in ("pending",):
            logger.warning(f"Task {task_id} is not in pending state: {task.status}")
            return {"success": False, "error": f"Task status is {task.status}"}

        # 从平台配置获取 API Key
        platform_config = db.query(PlatformConfig).filter(
            PlatformConfig.provider == "runninghub",
            PlatformConfig.is_active == "true"
        ).first()
        api_key = platform_config.api_key if platform_config and platform_config.api_key else None

        logger.info(f"Retrieved API Key for task {task_id}: {api_key[:10] if api_key else 'None'}...")

        if not api_key:
            task.status = "failed"
            task.error_message = "RunningHub API Key not configured. Please configure it in Platform Config."
            task.completed_at = datetime.utcnow()
            db.commit()
            return {"success": False, "error": "API Key not configured"}

        adapter = RunningHubAdapter(api_key=api_key)
        input_params = json.loads(task.input_params)

        character_image_url = input_params.get("character_image_url", "")
        motion_video_url = input_params.get("motion_video_url", "")
        prompt = input_params.get("prompt", "")

        # 上传本地文件到 RunningHub（使用同步方法，获取公网可访问的 URL）
        def upload_to_runninghub(url: str, filename: str) -> str:
            """下载本地文件并上传到 RunningHub，获取 download_url"""
            logger.info(f"upload_to_runninghub called with url={url}, filename={filename}")
            # RunningHub 的 URL 直接返回
            if "runninghub" in url.lower() or url.endswith(".runninghub.cn"):
                logger.info(f"URL is already RunningHub URL, returning directly")
                return url
            # 本地 URL 需要下载后上传到 RunningHub
            logger.info(f"Downloading file from {url}")
            file_bytes = _download_file_sync(url)
            logger.info(f"Downloaded {len(file_bytes)} bytes, uploading to RunningHub")
            result = adapter.upload_file_sync(file_bytes, filename)
            logger.info(f"Upload complete, result URL: {result}")
            return result

        # 上传图片和视频到 RunningHub（使用同步方法）
        try:
            if character_image_url:
                logger.info(f"Uploading character image to RunningHub: {character_image_url}")
                character_image_url = upload_to_runninghub(character_image_url, "character.png")
                logger.info(f"Character image uploaded successfully: {character_image_url}")

            if motion_video_url:
                logger.info(f"Uploading motion video to RunningHub: {motion_video_url}")
                motion_video_url = upload_to_runninghub(motion_video_url, "motion.mp4")
                logger.info(f"Motion video uploaded successfully: {motion_video_url}")
        except Exception as e:
            import traceback
            logger.error(f"Failed to upload files to RunningHub: {e}")
            logger.error(traceback.format_exc())
            task.status = "failed"
            task.error_message = f"Failed to upload files to RunningHub: {str(e)}"
            task.completed_at = datetime.utcnow()
            db.commit()
            return {"success": False, "error": str(e)}

        # 提交任务到 RunningHub（使用同步方法）
        try:
            runninghub_task_id = adapter.transfer_motion_sync(
                character_image_url=character_image_url,
                motion_video_url=motion_video_url,
                prompt=prompt,
            )
        except Exception as e:
            task.status = "failed"
            task.error_message = f"Failed to submit to RunningHub: {str(e)}"
            task.completed_at = datetime.utcnow()
            db.commit()
            return {"success": False, "error": str(e)}

        # 保存 RunningHub 任务 ID
        task.runninghub_task_id = runninghub_task_id
        task.status = "processing"
        task.started_at = datetime.utcnow()
        db.commit()

        # 启动轮询
        poll_generation_task(task_id)

        return {"success": True, "runninghub_task_id": runninghub_task_id}

    except Exception as e:
        logger.error(f"Unexpected error in process_motion_transfer: {e}")
        return {"success": False, "error": str(e)}
    finally:
        db.close()


async def _download_file(url: str) -> bytes:
    """下载文件内容（异步版本）"""
    import httpx
    async with httpx.AsyncClient(timeout=120) as client:
        response = await client.get(url)
        response.raise_for_status()
        return response.content


def _download_file_sync(url: str) -> bytes:
    """下载文件内容（同步版本，用于 Huey Worker）"""
    import httpx
    with httpx.Client(timeout=120) as client:
        response = client.get(url)
        response.raise_for_status()
        return response.content
