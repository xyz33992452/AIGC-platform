import json
import logging
from datetime import datetime
from typing import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.video_task import VideoTask
from app.utils.pagination import PaginationParams, paginate

logger = logging.getLogger(__name__)

# 视频处理任务积分消耗
VIDEO_CREDITS_COST = {
    "de_ai": 5,
    "matting": 8,
    "merge": 5,
    "blur": 3,
    "noise": 3,
    "convert": 2,
    "concat": 5,
}


class VideoProcessService:
    """视频处理服务"""

    def create_task(
        self,
        db: Session,
        user_id: str,
        task_type: str,
        input_url: str = "",
        params: dict | None = None,
    ) -> VideoTask:
        """创建视频处理任务"""
        if task_type not in VIDEO_CREDITS_COST:
            raise ValueError(f"不支持的任务类型: {task_type}")

        task = VideoTask(
            user_id=user_id,
            task_type=task_type,
            status="pending",
            input_url=input_url,
            params=json.dumps(params or {}, ensure_ascii=False),
            credits_cost=VIDEO_CREDITS_COST[task_type],
        )
        db.add(task)
        db.commit()
        db.refresh(task)

        logger.info(f"Created video task: {task.id}, type={task_type} for user {user_id}")
        return task

    def get_task(self, db: Session, task_id: str) -> VideoTask | None:
        """获取任务详情"""
        return db.query(VideoTask).filter(VideoTask.id == task_id).first()

    def get_user_task(
        self, db: Session, task_id: str, user_id: str
    ) -> VideoTask | None:
        """获取用户的任务详情"""
        return (
            db.query(VideoTask)
            .filter(VideoTask.id == task_id, VideoTask.user_id == user_id)
            .first()
        )

    def list_tasks(
        self,
        db: Session,
        user_id: str,
        task_type: str | None = None,
        status: str | None = None,
        params: PaginationParams | None = None,
    ) -> tuple[Sequence[VideoTask], int]:
        """获取任务列表"""
        query = select(VideoTask).filter(VideoTask.user_id == user_id)
        if task_type:
            query = query.filter(VideoTask.task_type == task_type)
        if status:
            query = query.filter(VideoTask.status == status)
        query = query.order_by(VideoTask.created_at.desc())
        params = params or PaginationParams()
        return paginate(query, params, db)

    def update_task_status(
        self,
        db: Session,
        task: VideoTask,
        status: str,
        output_url: str = "",
        error_message: str = "",
    ) -> VideoTask:
        """更新任务状态"""
        task.status = status
        if output_url:
            task.output_url = output_url
        if error_message:
            task.error_message = error_message
        if status in ("completed", "failed"):
            task.completed_at = datetime.utcnow()

        db.commit()
        db.refresh(task)
        return task


def get_video_process_service() -> VideoProcessService:
    return VideoProcessService()
