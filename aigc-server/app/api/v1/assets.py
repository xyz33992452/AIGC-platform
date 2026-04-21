import logging

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user import User
from app.schemas.asset import (
    CharacterCreate, CharacterUpdate,
    CostumeCreate,
    SceneCreate,
    PropCreate,
)
from app.services.asset_service import get_asset_service
from app.utils.pagination import PaginationParams
from app.config import settings
from app.api.v1.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/assets", tags=["资产管理"])


# ========== Character ==========

@router.get("/characters", response_model=dict)
def list_characters(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    tags: str | None = Query(None, description="标签筛选，逗号分隔"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """人物列表"""
    asset_service = get_asset_service()
    params = PaginationParams(page=page, page_size=page_size)
    tag_list = tags.split(",") if tags else None

    characters, total = asset_service.list_characters(
        db=db,
        user_id=current_user.id,
        tags=tag_list,
        params=params,
    )

    return {
        "code": 200,
        "message": "success",
        "data": {
            "items": [
                {
                    "id": c.id,
                    "user_id": c.user_id,
                    "name": c.name,
                    "description": c.description,
                    "gender": c.gender,
                    "age_range": c.age_range,
                    "style_tags": c.style_tags,
                    "reference_images": c.reference_images,
                    "thumbnail_url": c.thumbnail_url,
                    "is_public": c.is_public,
                    "usage_count": c.usage_count,
                    "created_at": c.created_at.isoformat(),
                    "updated_at": c.updated_at.isoformat(),
                }
                for c in characters
            ],
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        },
    }


@router.post("/characters", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_character(
    data: CharacterCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """创建人物"""
    asset_service = get_asset_service()
    character = asset_service.create_character(
        db=db,
        user_id=current_user.id,
        name=data.name,
        description=data.description,
        gender=data.gender,
        age_range=data.age_range,
        style_tags=data.style_tags,
        reference_images=data.reference_images,
        thumbnail_url=data.thumbnail_url,
        is_public=data.is_public,
    )
    return {
        "code": 200,
        "message": "创建成功",
        "data": {
            "id": character.id,
            "name": character.name,
            "description": character.description,
            "gender": character.gender,
            "age_range": character.age_range,
            "style_tags": character.style_tags,
            "reference_images": character.reference_images,
            "thumbnail_url": character.thumbnail_url,
            "is_public": character.is_public,
            "created_at": character.created_at.isoformat(),
        },
    }


@router.get("/characters/{character_id}", response_model=dict)
def get_character(
    character_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """人物详情"""
    asset_service = get_asset_service()
    character = asset_service.get_character(db=db, character_id=character_id)
    if not character:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="人物不存在")

    return {
        "code": 200,
        "message": "success",
        "data": {
            "id": character.id,
            "user_id": character.user_id,
            "name": character.name,
            "description": character.description,
            "gender": character.gender,
            "age_range": character.age_range,
            "style_tags": character.style_tags,
            "reference_images": character.reference_images,
            "thumbnail_url": character.thumbnail_url,
            "is_public": character.is_public,
            "usage_count": character.usage_count,
            "created_at": character.created_at.isoformat(),
            "updated_at": character.updated_at.isoformat(),
        },
    }


@router.put("/characters/{character_id}", response_model=dict)
def update_character(
    character_id: str,
    data: CharacterUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """更新人物"""
    asset_service = get_asset_service()
    character = asset_service.get_character(db=db, character_id=character_id)
    if not character:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="人物不存在")

    if character.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="无权修改此人物",
        )

    update_dict = data.model_dump(exclude_unset=True)
    updated = asset_service.update_character(db=db, character=character, update_data=update_dict)

    return {
        "code": 200,
        "message": "更新成功",
        "data": {
            "id": updated.id,
            "name": updated.name,
            "description": updated.description,
            "gender": updated.gender,
            "age_range": updated.age_range,
            "style_tags": updated.style_tags,
            "reference_images": updated.reference_images,
            "thumbnail_url": updated.thumbnail_url,
            "is_public": updated.is_public,
            "updated_at": updated.updated_at.isoformat(),
        },
    }


@router.delete("/characters/{character_id}", response_model=dict)
def delete_character(
    character_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """删除人物"""
    asset_service = get_asset_service()
    character = asset_service.get_character(db=db, character_id=character_id)
    if not character:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="人物不存在")

    if character.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="无权删除此人物",
        )

    asset_service.delete_character(db=db, character=character)
    return {"code": 200, "message": "删除成功", "data": None}


# ========== Costume ==========

@router.get("/costumes", response_model=dict)
def list_costumes(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    category: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """服装列表"""
    asset_service = get_asset_service()
    params = PaginationParams(page=page, page_size=page_size)

    costumes, total = asset_service.list_costumes(
        db=db,
        user_id=current_user.id,
        category=category,
        params=params,
    )

    return {
        "code": 200,
        "message": "success",
        "data": {
            "items": [
                {
                    "id": c.id,
                    "user_id": c.user_id,
                    "name": c.name,
                    "category": c.category,
                    "image_url": c.image_url,
                    "thumbnail_url": c.thumbnail_url,
                    "character_ids": c.character_ids,
                    "tags": c.tags,
                    "created_at": c.created_at.isoformat(),
                    "updated_at": c.updated_at.isoformat(),
                }
                for c in costumes
            ],
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        },
    }


@router.post("/costumes", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_costume(
    data: CostumeCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """创建服装"""
    asset_service = get_asset_service()
    costume = asset_service.create_costume(
        db=db,
        user_id=current_user.id,
        name=data.name,
        category=data.category,
        image_url=data.image_url,
        thumbnail_url=data.thumbnail_url,
        character_ids=data.character_ids,
        tags=data.tags,
    )
    return {
        "code": 200,
        "message": "创建成功",
        "data": {
            "id": costume.id,
            "name": costume.name,
            "category": costume.category,
            "image_url": costume.image_url,
            "thumbnail_url": costume.thumbnail_url,
            "character_ids": costume.character_ids,
            "tags": costume.tags,
            "created_at": costume.created_at.isoformat(),
        },
    }


# ========== Scene ==========

@router.get("/scenes", response_model=dict)
def list_scenes(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    category: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """场景列表"""
    asset_service = get_asset_service()
    params = PaginationParams(page=page, page_size=page_size)

    scenes, total = asset_service.list_scenes(
        db=db,
        user_id=current_user.id,
        category=category,
        params=params,
    )

    return {
        "code": 200,
        "message": "success",
        "data": {
            "items": [
                {
                    "id": s.id,
                    "user_id": s.user_id,
                    "name": s.name,
                    "category": s.category,
                    "image_url": s.image_url,
                    "thumbnail_url": s.thumbnail_url,
                    "lighting": s.lighting,
                    "atmosphere": s.atmosphere,
                    "color_tone": s.color_tone,
                    "tags": s.tags,
                    "created_at": s.created_at.isoformat(),
                    "updated_at": s.updated_at.isoformat(),
                }
                for s in scenes
            ],
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        },
    }


@router.post("/scenes", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_scene(
    data: SceneCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """创建场景"""
    asset_service = get_asset_service()
    scene = asset_service.create_scene(
        db=db,
        user_id=current_user.id,
        name=data.name,
        category=data.category,
        image_url=data.image_url,
        thumbnail_url=data.thumbnail_url,
        lighting=data.lighting,
        atmosphere=data.atmosphere,
        color_tone=data.color_tone,
        tags=data.tags,
    )
    return {
        "code": 200,
        "message": "创建成功",
        "data": {
            "id": scene.id,
            "name": scene.name,
            "category": scene.category,
            "image_url": scene.image_url,
            "thumbnail_url": scene.thumbnail_url,
            "lighting": scene.lighting,
            "atmosphere": scene.atmosphere,
            "color_tone": scene.color_tone,
            "tags": scene.tags,
            "created_at": scene.created_at.isoformat(),
        },
    }


# ========== Prop ==========

@router.get("/props", response_model=dict)
def list_props(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """道具列表"""
    asset_service = get_asset_service()
    params = PaginationParams(page=page, page_size=page_size)

    props, total = asset_service.list_props(
        db=db,
        user_id=current_user.id,
        params=params,
    )

    return {
        "code": 200,
        "message": "success",
        "data": {
            "items": [
                {
                    "id": p.id,
                    "user_id": p.user_id,
                    "name": p.name,
                    "image_url": p.image_url,
                    "thumbnail_url": p.thumbnail_url,
                    "has_transparent_bg": p.has_transparent_bg,
                    "scene_ids": p.scene_ids,
                    "tags": p.tags,
                    "created_at": p.created_at.isoformat(),
                    "updated_at": p.updated_at.isoformat(),
                }
                for p in props
            ],
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        },
    }


@router.post("/props", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_prop(
    data: PropCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """创建道具"""
    asset_service = get_asset_service()
    prop = asset_service.create_prop(
        db=db,
        user_id=current_user.id,
        name=data.name,
        image_url=data.image_url,
        thumbnail_url=data.thumbnail_url,
        has_transparent_bg=data.has_transparent_bg,
        scene_ids=data.scene_ids,
        tags=data.tags,
    )
    return {
        "code": 200,
        "message": "创建成功",
        "data": {
            "id": prop.id,
            "name": prop.name,
            "image_url": prop.image_url,
            "thumbnail_url": prop.thumbnail_url,
            "has_transparent_bg": prop.has_transparent_bg,
            "scene_ids": prop.scene_ids,
            "tags": prop.tags,
            "created_at": prop.created_at.isoformat(),
        },
    }


# ========== File Upload ==========

@router.post("/upload", response_model=dict)
async def upload_file(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """通用文件上传（存到 MinIO）"""
    # 检查文件大小
    contents = await file.read()
    if len(contents) > settings.MAX_UPLOAD_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"文件大小超过限制 ({settings.MAX_UPLOAD_SIZE // (1024 * 1024)}MB)",
        )

    asset_service = get_asset_service()
    content_type = file.content_type or "application/octet-stream"

    try:
        result = asset_service.upload_file(
            file_bytes=contents,
            filename=file.filename or "unknown",
            content_type=content_type,
        )
        return {
            "code": 200,
            "message": "上传成功",
            "data": result,
        }
    except Exception as e:
        logger.error(f"File upload failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"文件上传失败: {str(e)}",
        )
