import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user import User
from app.services.showcase_service import get_showcase_service
from app.utils.pagination import PaginationParams
from app.api.v1.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/showcase", tags=["作品展示"])


@router.get("/works", response_model=dict)
def list_works(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    category: str | None = Query(None),
    tags: str | None = Query(None, description="标签筛选，逗号分隔"),
    user_id: str | None = Query(None),
    db: Session = Depends(get_db),
):
    """作品列表（公开）"""
    service = get_showcase_service()
    params = PaginationParams(page=page, page_size=page_size)
    tag_list = tags.split(",") if tags else None

    works, total = service.list_works(
        db=db,
        category=category,
        tags=tag_list,
        user_id=user_id,
        is_public=True,
        params=params,
    )

    return {
        "code": 200,
        "message": "success",
        "data": {
            "items": [
                {
                    "id": w.id,
                    "user_id": w.user_id,
                    "title": w.title,
                    "description": w.description,
                    "cover_url": w.cover_url,
                    "tags": w.tags,
                    "category": w.category,
                    "is_public": w.is_public,
                    "like_count": w.like_count,
                    "favorite_count": w.favorite_count,
                    "view_count": w.view_count,
                    "created_at": w.created_at.isoformat(),
                }
                for w in works
            ],
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        },
    }


@router.get("/works/{work_id}", response_model=dict)
def get_work(
    work_id: str,
    db: Session = Depends(get_db),
):
    """作品详情（公开）"""
    service = get_showcase_service()
    work = service.get_work(db=db, work_id=work_id)
    if not work:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="作品不存在")

    return {
        "code": 200,
        "message": "success",
        "data": {
            "id": work.id,
            "user_id": work.user_id,
            "title": work.title,
            "description": work.description,
            "video_url": work.video_url,
            "cover_url": work.cover_url,
            "tags": work.tags,
            "category": work.category,
            "generation_task_id": work.generation_task_id,
            "is_public": work.is_public,
            "like_count": work.like_count,
            "favorite_count": work.favorite_count,
            "view_count": work.view_count,
            "created_at": work.created_at.isoformat(),
            "updated_at": work.updated_at.isoformat(),
        },
    }


@router.get("/tags", response_model=dict)
def get_tags(
    db: Session = Depends(get_db),
):
    """标签列表（公开）"""
    service = get_showcase_service()
    tags = service.get_tags(db=db)
    return {
        "code": 200,
        "message": "success",
        "data": tags,
    }


@router.get("/my-works", response_model=dict)
def list_my_works(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """我的作品列表（需登录）"""
    service = get_showcase_service()
    params = PaginationParams(page=page, page_size=page_size)

    works, total = service.list_works(
        db=db,
        user_id=current_user.id,
        is_public=None,  # 包括公开和私密
        params=params,
    )

    return {
        "code": 200,
        "message": "success",
        "data": {
            "items": [
                {
                    "id": w.id,
                    "user_id": w.user_id,
                    "title": w.title,
                    "description": w.description,
                    "cover_url": w.cover_url,
                    "tags": w.tags,
                    "category": w.category,
                    "is_public": w.is_public,
                    "like_count": w.like_count,
                    "favorite_count": w.favorite_count,
                    "view_count": w.view_count,
                    "created_at": w.created_at.isoformat(),
                }
                for w in works
            ],
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        },
    }


@router.post("/works/{work_id}/like", response_model=dict)
def like_work(
    work_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """点赞作品"""
    service = get_showcase_service()
    try:
        work = service.like_work(db=db, work_id=work_id, user_id=current_user.id)
        return {
            "code": 200,
            "message": "点赞成功",
            "data": {
                "id": work.id,
                "like_count": work.like_count,
            },
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.post("/works/{work_id}/favorite", response_model=dict)
def favorite_work(
    work_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """收藏作品"""
    service = get_showcase_service()
    try:
        work = service.favorite_work(db=db, work_id=work_id, user_id=current_user.id)
        return {
            "code": 200,
            "message": "收藏成功",
            "data": {
                "id": work.id,
                "favorite_count": work.favorite_count,
            },
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
