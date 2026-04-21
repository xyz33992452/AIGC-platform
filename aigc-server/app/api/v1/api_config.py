import json
import logging

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user import User
from app.schemas.api_config import ApiConfigCreate, ApiConfigUpdate
from app.services.api_config_service import get_api_config_service
from app.utils.pagination import PaginationParams
from app.api.v1.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api-config", tags=["接口管理"])


@router.get("", response_model=dict)
def list_api_configs(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    function_type: str | None = Query(None),
    is_active: bool | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """配置列表"""
    service = get_api_config_service()
    params = PaginationParams(page=page, page_size=page_size)

    configs, total = service.list_configs(
        db=db,
        function_type=function_type,
        is_active=is_active,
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
                    "provider": c.provider,
                    "function_type": c.function_type,
                    "api_url": c.api_url,
                    "auth_type": c.auth_type,
                    "auth_config": json.loads(c.auth_config) if c.auth_config else {},
                    "request_template": json.loads(c.request_template) if c.request_template else {},
                    "priority": c.priority,
                    "is_active": c.is_active,
                    "is_default": c.is_default,
                    "success_count": c.success_count,
                    "fail_count": c.fail_count,
                    "avg_response_ms": c.avg_response_ms,
                    "health_status": c.health_status,
                    "created_at": c.created_at.isoformat(),
                    "updated_at": c.updated_at.isoformat(),
                }
                for c in configs
            ],
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        },
    }


@router.get("/templates", response_model=dict)
def get_templates(
    current_user: User = Depends(get_current_user),
):
    """获取预设模板列表"""
    service = get_api_config_service()
    templates = service.get_templates()
    return {
        "code": 200,
        "message": "success",
        "data": templates,
    }


@router.post("", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_api_config(
    data: ApiConfigCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """创建配置"""
    service = get_api_config_service()

    try:
        config = service.create_config(
            db=db,
            user_id=current_user.id,
            name=data.name,
            provider=data.provider,
            function_type=data.function_type,
            api_url=data.api_url,
            auth_type=data.auth_type,
            auth_config=data.auth_config,
            request_template=data.request_template,
            priority=data.priority,
            is_active=data.is_active,
            is_default=data.is_default,
        )
        return {
            "code": 200,
            "message": "创建成功",
            "data": {
                "id": config.id,
                "name": config.name,
                "provider": config.provider,
                "function_type": config.function_type,
                "api_url": config.api_url,
                "auth_type": config.auth_type,
                "priority": config.priority,
                "is_active": config.is_active,
                "is_default": config.is_default,
                "created_at": config.created_at.isoformat(),
            },
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"创建配置失败: {str(e)}",
        )


@router.put("/{config_id}", response_model=dict)
def update_api_config(
    config_id: str,
    data: ApiConfigUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """更新配置"""
    service = get_api_config_service()
    config = service.get_config(db=db, config_id=config_id)
    if not config:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="配置不存在")

    if config.user_id and config.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="无权修改此配置",
        )

    update_dict = data.model_dump(exclude_unset=True)
    updated = service.update_config(db=db, config=config, update_data=update_dict)

    return {
        "code": 200,
        "message": "更新成功",
        "data": {
            "id": updated.id,
            "name": updated.name,
            "provider": updated.provider,
            "function_type": updated.function_type,
            "api_url": updated.api_url,
            "priority": updated.priority,
            "is_active": updated.is_active,
            "updated_at": updated.updated_at.isoformat(),
        },
    }


@router.delete("/{config_id}", response_model=dict)
def delete_api_config(
    config_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """删除配置"""
    service = get_api_config_service()
    config = service.get_config(db=db, config_id=config_id)
    if not config:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="配置不存在")

    if config.user_id and config.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="无权删除此配置",
        )

    service.delete_config(db=db, config=config)
    return {"code": 200, "message": "删除成功", "data": None}


@router.put("/{config_id}/activate", response_model=dict)
def activate_config(
    config_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """激活配置"""
    service = get_api_config_service()
    config = service.get_config(db=db, config_id=config_id)
    if not config:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="配置不存在")

    activated = service.activate_config(db=db, config=config)
    return {
        "code": 200,
        "message": "激活成功",
        "data": {
            "id": activated.id,
            "is_active": activated.is_active,
        },
    }


@router.get("/{config_id}/stats", response_model=dict)
def get_config_stats(
    config_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """查看调用统计"""
    service = get_api_config_service()
    try:
        stats = service.get_config_stats(db=db, config_id=config_id)
        return {
            "code": 200,
            "message": "success",
            "data": {
                **stats,
                "last_health_check": (
                    stats["last_health_check"].isoformat()
                    if stats["last_health_check"]
                    else None
                ),
            },
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.post("/{config_id}/test", response_model=dict)
def test_config(
    config_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """测试接口连通性"""
    service = get_api_config_service()
    config = service.get_config(db=db, config_id=config_id)
    if not config:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="配置不存在")

    # 简单测试：检查 API URL 是否可达
    import httpx
    try:
        with httpx.Client(timeout=10) as client:
            if config.api_url:
                response = client.get(
                    config.api_url.replace("/submit", "/status"),
                    headers={"Authorization": "Bearer test"},
                )
                is_reachable = response.status_code in (200, 400, 401, 404, 405)
            else:
                is_reachable = False
    except httpx.HTTPError:
        is_reachable = False

    return {
        "code": 200,
        "message": "测试完成",
        "data": {
            "config_id": config_id,
            "is_reachable": is_reachable,
            "api_url": config.api_url,
        },
    }
