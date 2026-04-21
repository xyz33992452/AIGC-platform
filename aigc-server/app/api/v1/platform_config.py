import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user import User
from app.schemas.platform_config import PlatformConfigCreate, PlatformConfigUpdate
from app.services.platform_config_service import get_platform_config_service
from app.api.v1.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/platform-config", tags=["平台配置"])


@router.get("", response_model=dict)
def list_platform_configs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """获取所有平台配置"""
    service = get_platform_config_service()
    configs = service.list_configs(db=db)

    return {
        "code": 200,
        "message": "success",
        "data": [
            {
                "id": c.id,
                "provider": c.provider,
                "api_key": c.api_key,
                "base_url": c.base_url,
                "is_active": c.is_active == "true",
                "created_at": c.created_at.isoformat(),
                "updated_at": c.updated_at.isoformat(),
            }
            for c in configs
        ],
    }


@router.get("/{provider}", response_model=dict)
def get_platform_config(
    provider: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """获取指定平台配置"""
    service = get_platform_config_service()
    config = service.get_config(db=db, provider=provider)
    if not config:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="平台配置不存在")

    return {
        "code": 200,
        "message": "success",
        "data": {
            "id": config.id,
            "provider": config.provider,
            "api_key": config.api_key,
            "base_url": config.base_url,
            "is_active": config.is_active == "true",
            "created_at": config.created_at.isoformat(),
            "updated_at": config.updated_at.isoformat(),
        },
    }


@router.put("/{provider}", response_model=dict)
def update_platform_config(
    provider: str,
    data: PlatformConfigUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """更新平台配置"""
    service = get_platform_config_service()
    config = service.get_config(db=db, provider=provider)
    if not config:
        # 如果不存在，创建新的
        config = service.create_config(
            db=db,
            provider=provider,
            api_key=data.api_key or "",
            base_url=data.base_url or "",
        )
    else:
        config = service.update_config(
            db=db,
            config=config,
            api_key=data.api_key,
            base_url=data.base_url,
            is_active=data.is_active,
        )

    return {
        "code": 200,
        "message": "更新成功",
        "data": {
            "id": config.id,
            "provider": config.provider,
            "api_key": config.api_key,
            "base_url": config.base_url,
            "is_active": config.is_active == "true",
            "updated_at": config.updated_at.isoformat(),
        },
    }