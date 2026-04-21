import json
import logging
import os
import tempfile
from datetime import datetime

from huey import crontab

from app.tasks.huey_app import huey
from app.core.database import SessionLocal
from app.models.video_task import VideoTask
from app.utils.ffmpeg import (
    de_ai_video,
    matting_video,
    merge_video_image,
    blur_video,
    add_noise,
    convert_video,
    concat_videos,
)
from app.utils.storage import MinIOStorage

logger = logging.getLogger(__name__)


def _download_from_storage(storage: MinIOStorage, url: str) -> tuple[bytes, str]:
    """从存储下载文件，返回 (bytes, filename)"""
    import httpx

    # 如果是 MinIO URL，使用 storage 下载
    if "/aigc-platform/" in url:
        object_name = url.split("/aigc-platform/")[-1]
        file_bytes = storage.download_file(object_name)
        return file_bytes, object_name.split("/")[-1]
    else:
        # 使用 httpx 下载外部 URL
        response = httpx.get(url, timeout=120)
        response.raise_for_status()
        filename = url.split("/")[-1].split("?")[0]
        return response.content, filename


def _process_video_task(task_id: str, process_func) -> dict:
    """
    通用视频任务处理流程
    process_func(input_path, output_path, params) -> output_path
    """
    db = SessionLocal()
    try:
        task = db.query(VideoTask).filter(VideoTask.id == task_id).first()
        if not task:
            logger.error(f"Video task not found: {task_id}")
            return {"success": False, "error": "Task not found"}

        if task.status not in ("pending",):
            logger.warning(f"Task {task_id} is not in pending state: {task.status}")
            return {"success": False, "error": f"Task status is {task.status}"}

        # 更新状态
        task.status = "processing"
        db.commit()

        storage = MinIOStorage()
        params = json.loads(task.params) if task.params else {}

        # 下载输入文件
        input_bytes, input_filename = _download_from_storage(storage, task.input_url)

        # 创建临时目录
        with tempfile.TemporaryDirectory() as tmpdir:
            input_path = os.path.join(tmpdir, input_filename)
            output_filename = f"processed_{input_filename}"
            output_path = os.path.join(tmpdir, output_filename)

            # 写入输入文件
            with open(input_path, "wb") as f:
                f.write(input_bytes)

            # 执行处理
            try:
                if task.task_type == "concat":
                    # 拼接任务需要多个文件
                    video_urls = params.get("video_urls", [task.input_url])
                    video_paths = [input_path]
                    for url in video_urls[1:]:
                        bytes_data, fname = _download_from_storage(storage, url)
                        vp = os.path.join(tmpdir, fname)
                        with open(vp, "wb") as f:
                            f.write(bytes_data)
                        video_paths.append(vp)
                    result_path = concat_videos(video_paths, output_path)
                elif task.task_type == "merge":
                    # 合并任务需要额外的图片
                    image_url = params.get("image_url", "")
                    if image_url:
                        img_bytes, img_fname = _download_from_storage(storage, image_url)
                        image_path = os.path.join(tmpdir, img_fname)
                        with open(image_path, "wb") as f:
                            f.write(img_bytes)
                        result_path = merge_video_image(
                            input_path, image_path, output_path, params
                        )
                    else:
                        result_path = process_func(input_path, output_path, params)
                else:
                    result_path = process_func(input_path, output_path, params)
            except Exception as e:
                task.status = "failed"
                task.error_message = f"FFmpeg processing failed: {str(e)}"
                task.completed_at = datetime.utcnow()
                db.commit()
                return {"success": False, "error": str(e)}

            # 读取输出文件
            with open(result_path, "rb") as f:
                output_bytes = f.read()

        # 上传结果到 MinIO
        ext = os.path.splitext(output_filename)[1] or ".mp4"
        object_name = f"videos/{task.task_type}/{task_id}{ext}"
        content_type = "video/mp4" if ext == ".mp4" else "video/webm"

        output_url = storage.upload_file(
            file_bytes=output_bytes,
            object_name=object_name,
            content_type=content_type,
        )

        # 更新任务状态
        task.status = "completed"
        task.output_url = output_url
        task.completed_at = datetime.utcnow()
        db.commit()

        logger.info(f"Video task {task_id} ({task.task_type}) completed")
        return {"success": True, "output_url": output_url}

    except Exception as e:
        logger.error(f"Unexpected error processing video task {task_id}: {e}")
        if task:
            task.status = "failed"
            task.error_message = str(e)
            task.completed_at = datetime.utcnow()
            db.commit()
        return {"success": False, "error": str(e)}
    finally:
        db.close()


@huey.task()
def process_de_ai(task_id: str) -> dict:
    """FFmpeg 去AI味管线"""
    return _process_video_task(task_id, de_ai_video)


@huey.task()
def process_matting(task_id: str) -> dict:
    """视频抠像"""
    def matting_wrapper(input_path, output_path, params):
        return matting_video(input_path, output_path)
    return _process_video_task(task_id, matting_wrapper)


@huey.task()
def process_merge(task_id: str) -> dict:
    """视频合并"""
    def merge_wrapper(input_path, output_path, params):
        return merge_video_image(input_path, "", output_path, params)
    return _process_video_task(task_id, merge_wrapper)


@huey.task()
def process_blur(task_id: str) -> dict:
    """视频模糊"""
    return _process_video_task(task_id, blur_video)


@huey.task()
def process_noise(task_id: str) -> dict:
    """白噪音添加"""
    return _process_video_task(task_id, add_noise)


@huey.task()
def process_convert(task_id: str) -> dict:
    """格式转换"""
    return _process_video_task(task_id, convert_video)


@huey.task()
def process_concat(task_id: str) -> dict:
    """视频拼接"""
    return _process_video_task(task_id, concat_videos)
