from sqlalchemy import String, Integer, Text, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import BaseModel


class VideoTask(BaseModel):
    __tablename__ = "video_tasks"

    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    task_type: Mapped[str] = mapped_column(
        String(50), nullable=False
    )  # de_ai / matting / merge / blur / noise / convert / concat
    status: Mapped[str] = mapped_column(
        String(20), default="pending"
    )  # pending / processing / completed / failed
    input_url: Mapped[str] = mapped_column(String(500), default="")
    output_url: Mapped[str] = mapped_column(String(500), default="")
    params: Mapped[str] = mapped_column(Text, default="{}")  # JSON string
    error_message: Mapped[str] = mapped_column(Text, default="")
    credits_cost: Mapped[int] = mapped_column(Integer, default=0)
    completed_at: Mapped[DateTime | None] = mapped_column(DateTime, nullable=True)
