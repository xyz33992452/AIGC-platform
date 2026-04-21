from sqlalchemy import String, Integer, Text, Boolean, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import BaseModel


class Character(BaseModel):
    __tablename__ = "characters"

    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="")
    gender: Mapped[str] = mapped_column(String(20), default="unknown")
    age_range: Mapped[str] = mapped_column(String(50), default="")
    style_tags: Mapped[str] = mapped_column(Text, default="[]")  # JSON string
    reference_images: Mapped[str] = mapped_column(Text, default="[]")  # JSON string
    thumbnail_url: Mapped[str] = mapped_column(String(500), default="")
    is_public: Mapped[bool] = mapped_column(Boolean, default=True)
    usage_count: Mapped[int] = mapped_column(Integer, default=0)


class Costume(BaseModel):
    __tablename__ = "costumes"

    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    category: Mapped[str] = mapped_column(String(50), default="上装")  # 上装/下装/鞋帽/配饰
    image_url: Mapped[str] = mapped_column(String(500), default="")
    thumbnail_url: Mapped[str] = mapped_column(String(500), default="")
    character_ids: Mapped[str] = mapped_column(Text, default="[]")  # JSON string
    tags: Mapped[str] = mapped_column(Text, default="[]")  # JSON string


class Scene(BaseModel):
    __tablename__ = "scenes"

    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    category: Mapped[str] = mapped_column(String(50), default="室内")  # 室内/室外/抽象/特殊
    image_url: Mapped[str] = mapped_column(String(500), default="")
    thumbnail_url: Mapped[str] = mapped_column(String(500), default="")
    lighting: Mapped[str] = mapped_column(String(100), default="")
    atmosphere: Mapped[str] = mapped_column(String(100), default="")
    color_tone: Mapped[str] = mapped_column(String(100), default="")
    tags: Mapped[str] = mapped_column(Text, default="[]")  # JSON string


class Prop(BaseModel):
    __tablename__ = "props"

    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    image_url: Mapped[str] = mapped_column(String(500), default="")
    thumbnail_url: Mapped[str] = mapped_column(String(500), default="")
    has_transparent_bg: Mapped[bool] = mapped_column(Boolean, default=False)
    scene_ids: Mapped[str] = mapped_column(Text, default="[]")  # JSON string
    tags: Mapped[str] = mapped_column(Text, default="[]")  # JSON string
