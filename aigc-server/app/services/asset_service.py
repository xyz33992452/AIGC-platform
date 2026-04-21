import json
import logging
import uuid
from typing import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.asset import Character, Costume, Scene, Prop
from app.utils.pagination import PaginationParams, paginate
from app.utils.storage import MinIOStorage

logger = logging.getLogger(__name__)


class AssetService:
    """资产管理服务"""

    def __init__(self, storage: MinIOStorage | None = None):
        self._storage = storage
        self._storage_initialized = False
        self._storage_available = False

    def _init_storage(self):
        """初始化存储，检查 MinIO 是否可用"""
        if not self._storage_initialized:
            try:
                self._storage = self._storage or MinIOStorage()
                # 快速检查 MinIO 是否可用
                self._storage.client.bucket_exists(self._storage.bucket_name)
                self._storage_available = True
            except Exception as e:
                logger.warning(f"MinIO not available, using local storage: {e}")
                self._storage = None
                self._storage_available = False
            self._storage_initialized = True
        return self._storage_available

    @property
    def storage(self) -> MinIOStorage | None:
        self._init_storage()
        return self._storage

    # ========== Character ==========

    def create_character(
        self,
        db: Session,
        user_id: str,
        name: str,
        description: str = "",
        gender: str = "unknown",
        age_range: str = "",
        style_tags: list[str] | None = None,
        reference_images: list[str] | None = None,
        thumbnail_url: str = "",
        is_public: bool = True,
    ) -> Character:
        """创建人物"""
        character = Character(
            user_id=user_id,
            name=name,
            description=description,
            gender=gender,
            age_range=age_range,
            style_tags=json.dumps(style_tags or [], ensure_ascii=False),
            reference_images=json.dumps(reference_images or [], ensure_ascii=False),
            thumbnail_url=thumbnail_url,
            is_public=is_public,
        )
        db.add(character)
        db.commit()
        db.refresh(character)
        return character

    def get_character(self, db: Session, character_id: str) -> Character | None:
        """获取人物详情"""
        return db.query(Character).filter(Character.id == character_id).first()

    def list_characters(
        self,
        db: Session,
        user_id: str | None = None,
        is_public: bool | None = None,
        tags: list[str] | None = None,
        params: PaginationParams | None = None,
    ) -> tuple[Sequence[Character], int]:
        """获取人物列表"""
        query = select(Character)
        if user_id:
            query = query.filter(Character.user_id == user_id)
        if is_public is not None:
            query = query.filter(Character.is_public == is_public)
        if tags:
            for tag in tags:
                query = query.filter(Character.style_tags.contains(tag))

        query = query.order_by(Character.created_at.desc())
        params = params or PaginationParams()
        return paginate(query, params, db)

    def update_character(
        self,
        db: Session,
        character: Character,
        update_data: dict,
    ) -> Character:
        """更新人物"""
        for key, value in update_data.items():
            if value is not None and hasattr(character, key):
                if key in ("style_tags", "reference_images") and isinstance(value, list):
                    value = json.dumps(value, ensure_ascii=False)
                setattr(character, key, value)

        db.commit()
        db.refresh(character)
        return character

    def delete_character(self, db: Session, character: Character) -> None:
        """删除人物"""
        db.delete(character)
        db.commit()

    # ========== Costume ==========

    def create_costume(
        self,
        db: Session,
        user_id: str,
        name: str,
        category: str = "上装",
        image_url: str = "",
        thumbnail_url: str = "",
        character_ids: list[str] | None = None,
        tags: list[str] | None = None,
    ) -> Costume:
        """创建服装"""
        costume = Costume(
            user_id=user_id,
            name=name,
            category=category,
            image_url=image_url,
            thumbnail_url=thumbnail_url,
            character_ids=json.dumps(character_ids or [], ensure_ascii=False),
            tags=json.dumps(tags or [], ensure_ascii=False),
        )
        db.add(costume)
        db.commit()
        db.refresh(costume)
        return costume

    def list_costumes(
        self,
        db: Session,
        user_id: str | None = None,
        category: str | None = None,
        params: PaginationParams | None = None,
    ) -> tuple[Sequence[Costume], int]:
        """获取服装列表"""
        query = select(Costume)
        if user_id:
            query = query.filter(Costume.user_id == user_id)
        if category:
            query = query.filter(Costume.category == category)
        query = query.order_by(Costume.created_at.desc())
        params = params or PaginationParams()
        return paginate(query, params, db)

    # ========== Scene ==========

    def create_scene(
        self,
        db: Session,
        user_id: str,
        name: str,
        category: str = "室内",
        image_url: str = "",
        thumbnail_url: str = "",
        lighting: str = "",
        atmosphere: str = "",
        color_tone: str = "",
        tags: list[str] | None = None,
    ) -> Scene:
        """创建场景"""
        scene = Scene(
            user_id=user_id,
            name=name,
            category=category,
            image_url=image_url,
            thumbnail_url=thumbnail_url,
            lighting=lighting,
            atmosphere=atmosphere,
            color_tone=color_tone,
            tags=json.dumps(tags or [], ensure_ascii=False),
        )
        db.add(scene)
        db.commit()
        db.refresh(scene)
        return scene

    def list_scenes(
        self,
        db: Session,
        user_id: str | None = None,
        category: str | None = None,
        params: PaginationParams | None = None,
    ) -> tuple[Sequence[Scene], int]:
        """获取场景列表"""
        query = select(Scene)
        if user_id:
            query = query.filter(Scene.user_id == user_id)
        if category:
            query = query.filter(Scene.category == category)
        query = query.order_by(Scene.created_at.desc())
        params = params or PaginationParams()
        return paginate(query, params, db)

    # ========== Prop ==========

    def create_prop(
        self,
        db: Session,
        user_id: str,
        name: str,
        image_url: str = "",
        thumbnail_url: str = "",
        has_transparent_bg: bool = False,
        scene_ids: list[str] | None = None,
        tags: list[str] | None = None,
    ) -> Prop:
        """创建道具"""
        prop = Prop(
            user_id=user_id,
            name=name,
            image_url=image_url,
            thumbnail_url=thumbnail_url,
            has_transparent_bg=has_transparent_bg,
            scene_ids=json.dumps(scene_ids or [], ensure_ascii=False),
            tags=json.dumps(tags or [], ensure_ascii=False),
        )
        db.add(prop)
        db.commit()
        db.refresh(prop)
        return prop

    def list_props(
        self,
        db: Session,
        user_id: str | None = None,
        params: PaginationParams | None = None,
    ) -> tuple[Sequence[Prop], int]:
        """获取道具列表"""
        query = select(Prop)
        if user_id:
            query = query.filter(Prop.user_id == user_id)
        query = query.order_by(Prop.created_at.desc())
        params = params or PaginationParams()
        return paginate(query, params, db)

    # ========== File Upload ==========

    def upload_file(
        self,
        file_bytes: bytes,
        filename: str,
        content_type: str = "application/octet-stream",
    ) -> dict:
        """上传文件到 MinIO 或本地存储"""
        # 先检查 MinIO 是否可用
        storage_available = self._init_storage()

        if not storage_available:
            # MinIO 不可用时保存到本地
            import os
            from app.config import settings
            upload_dir = "./data/uploads"
            os.makedirs(upload_dir, exist_ok=True)
            ext = filename.rsplit(".", 1)[-1] if "." in filename else "bin"
            object_name = f"{uuid.uuid4().hex}.{ext}"
            filepath = os.path.join(upload_dir, object_name)
            with open(filepath, "wb") as f:
                f.write(file_bytes)
            # 返回完整URL（本地存储时使用服务器地址）
            url = f"http://localhost:8000/uploads/{object_name}"
            logger.info(f"File saved to local storage: {filepath}, url: {url}")
            return {
                "url": url,
                "thumbnail_url": url,
                "object_name": object_name,
                "filename": filename,
            }

        # MinIO 可用时上传到 MinIO
        ext = filename.rsplit(".", 1)[-1] if "." in filename else "bin"
        object_name = f"uploads/{uuid.uuid4().hex}.{ext}"
        url = self.storage.upload_file(
            file_bytes=file_bytes,
            object_name=object_name,
            content_type=content_type,
        )
        logger.info(f"File uploaded to MinIO: {object_name}")
        return {
            "url": url,
            "thumbnail_url": url,
            "object_name": object_name,
            "filename": filename,
        }


def get_asset_service() -> AssetService:
    return AssetService()
