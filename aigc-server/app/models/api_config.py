from sqlalchemy import String, Integer, Text, Boolean, DateTime
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import BaseModel


class ApiConfig(BaseModel):
    __tablename__ = "api_configs"

    user_id: Mapped[str | None] = mapped_column(String(36), nullable=True, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    provider: Mapped[str] = mapped_column(String(50), default="runninghub")  # runninghub / custom
    function_type: Mapped[str] = mapped_column(
        String(50), nullable=False
    )  # character_gen / motion_transfer / image_to_video
    api_url: Mapped[str] = mapped_column(String(500), default="")
    auth_type: Mapped[str] = mapped_column(String(20), default="bearer")  # bearer / api_key
    auth_config: Mapped[str] = mapped_column(Text, default="{}")  # JSON string, encrypted
    request_template: Mapped[str] = mapped_column(Text, default="{}")  # JSON string
    priority: Mapped[int] = mapped_column(Integer, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    is_default: Mapped[bool] = mapped_column(Boolean, default=False)
    success_count: Mapped[int] = mapped_column(Integer, default=0)
    fail_count: Mapped[int] = mapped_column(Integer, default=0)
    avg_response_ms: Mapped[int] = mapped_column(Integer, default=0)
    last_health_check: Mapped[DateTime | None] = mapped_column(DateTime, nullable=True)
    health_status: Mapped[str] = mapped_column(
        String(20), default="unknown"
    )  # healthy / unhealthy / unknown
