from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import BaseModel


class PlatformConfig(BaseModel):
    """平台配置模型，存储各平台的API Key等全局配置"""
    __tablename__ = "platform_configs"

    provider: Mapped[str] = mapped_column(String(50), nullable=False, unique=True, index=True)
    api_key: Mapped[str] = mapped_column(Text, nullable=False, default="")
    base_url: Mapped[str] = mapped_column(String(500), nullable=False, default="")
    is_active: Mapped[str] = mapped_column(String(10), default="true")