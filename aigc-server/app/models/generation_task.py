from sqlalchemy import String, Integer, Text, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import BaseModel


class GenerationTask(BaseModel):
    __tablename__ = "generation_tasks"

    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    task_type: Mapped[str] = mapped_column(
        String(50), nullable=False
    )  # character_gen / motion_transfer / image_to_video
    status: Mapped[str] = mapped_column(
        String(20), default="pending"
    )  # pending / processing / completed / failed
    input_params: Mapped[str] = mapped_column(Text, default="{}")  # JSON string
    character_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("characters.id"), nullable=True
    )
    api_config_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("api_configs.id"), nullable=True
    )
    result_url: Mapped[str] = mapped_column(String(500), default="")
    result_thumbnail: Mapped[str] = mapped_column(String(500), default="")
    error_message: Mapped[str] = mapped_column(Text, default="")
    credits_cost: Mapped[int] = mapped_column(Integer, default=0)
    runninghub_task_id: Mapped[str] = mapped_column(String(100), default="")
    started_at: Mapped[DateTime | None] = mapped_column(DateTime, nullable=True)
    completed_at: Mapped[DateTime | None] = mapped_column(DateTime, nullable=True)
