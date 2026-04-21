import json
import logging
from datetime import datetime
from typing import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.generation_task import GenerationTask
from app.models.api_config import ApiConfig
from app.adapters.runninghub import RunningHubAdapter
from app.utils.pagination import PaginationParams, paginate
from app.config import settings
from app.tasks.generation_tasks import process_character_generation, process_motion_transfer

logger = logging.getLogger(__name__)

# 任务积分消耗配置
CREDITS_COST = {
    "character_gen": 5,
    "motion_transfer": 10,
    "image_to_video": 8,
}


class GenerationService:
    """生成任务服务"""

    def __init__(self, adapter: RunningHubAdapter | None = None):
        self.adapter = adapter or RunningHubAdapter()

    def create_character_gen_task(
        self,
        db: Session,
        user_id: str,
        prompt: str,
        reference_images: list[str] | None = None,
        style: str = "realistic",
        aspect_ratio: str = "1:1",
        character_id: str | None = None,
    ) -> GenerationTask:
        """创建文生图任务"""
        # 获取可用的 API 配置
        api_config = self._get_active_config(db, "character_gen")

        input_params = {
            "prompt": prompt,
            "reference_images": reference_images or [],
            "style": style,
            "aspect_ratio": aspect_ratio,
        }

        task = GenerationTask(
            user_id=user_id,
            task_type="character_gen",
            status="pending",
            input_params=json.dumps(input_params, ensure_ascii=False),
            character_id=character_id,
            api_config_id=api_config.id if api_config else None,
            credits_cost=CREDITS_COST["character_gen"],
        )
        db.add(task)
        db.commit()
        db.refresh(task)

        # 触发 Huey 异步任务处理
        process_character_generation(task.id)

        logger.info(f"Created character gen task: {task.id} for user {user_id}")
        return task

    def create_motion_transfer_task(
        self,
        db: Session,
        user_id: str,
        character_image_url: str,
        motion_video_url: str,
        prompt: str = "",
        character_id: str | None = None,
    ) -> GenerationTask:
        """创建动作迁移任务"""
        api_config = self._get_active_config(db, "motion_transfer")

        input_params = {
            "character_image_url": character_image_url,
            "motion_video_url": motion_video_url,
            "prompt": prompt,
        }

        task = GenerationTask(
            user_id=user_id,
            task_type="motion_transfer",
            status="pending",
            input_params=json.dumps(input_params, ensure_ascii=False),
            character_id=character_id,
            api_config_id=api_config.id if api_config else None,
            credits_cost=CREDITS_COST["motion_transfer"],
        )
        db.add(task)
        db.commit()
        db.refresh(task)

        # 不调用 Huey task，由 API 直接处理
        # API 中已有完整的同步执行逻辑

        logger.info(f"Created motion transfer task: {task.id} for user {user_id}")
        return task

    def get_task(self, db: Session, task_id: str) -> GenerationTask | None:
        """获取任务详情"""
        return db.query(GenerationTask).filter(GenerationTask.id == task_id).first()

    def get_user_task(
        self, db: Session, task_id: str, user_id: str
    ) -> GenerationTask | None:
        """获取用户的任务详情"""
        return (
            db.query(GenerationTask)
            .filter(GenerationTask.id == task_id, GenerationTask.user_id == user_id)
            .first()
        )

    def list_tasks(
        self,
        db: Session,
        user_id: str,
        task_type: str | None = None,
        status: str | None = None,
        params: PaginationParams | None = None,
    ) -> tuple[Sequence[GenerationTask], int]:
        """获取任务列表"""
        query = select(GenerationTask).filter(GenerationTask.user_id == user_id)
        if task_type:
            query = query.filter(GenerationTask.task_type == task_type)
        if status:
            query = query.filter(GenerationTask.status == status)
        query = query.order_by(GenerationTask.created_at.desc())
        params = params or PaginationParams()
        return paginate(query, params, db)

    def update_task_status(
        self,
        db: Session,
        task: GenerationTask,
        status: str,
        result_url: str = "",
        result_thumbnail: str = "",
        error_message: str = "",
        runninghub_task_id: str = "",
    ) -> GenerationTask:
        """更新任务状态"""
        task.status = status
        if result_url:
            task.result_url = result_url
        if result_thumbnail:
            task.result_thumbnail = result_thumbnail
        if error_message:
            task.error_message = error_message
        if runninghub_task_id:
            task.runninghub_task_id = runninghub_task_id

        if status == "processing":
            task.started_at = datetime.utcnow()
        elif status in ("completed", "failed"):
            task.completed_at = datetime.utcnow()

        db.commit()
        db.refresh(task)
        return task

    def _get_active_config(
        self, db: Session, function_type: str
    ) -> ApiConfig | None:
        """获取指定类型的活跃 API 配置"""
        return (
            db.query(ApiConfig)
            .filter(
                ApiConfig.function_type == function_type,
                ApiConfig.is_active == True,  # noqa: E712
            )
            .order_by(ApiConfig.priority.desc(), ApiConfig.is_default.desc())
            .first()
        )


def get_generation_service() -> GenerationService:
    return GenerationService()
