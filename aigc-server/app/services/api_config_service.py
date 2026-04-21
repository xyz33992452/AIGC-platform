import json
import logging
from datetime import datetime
from typing import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.api_config import ApiConfig
from app.utils.pagination import PaginationParams, paginate

logger = logging.getLogger(__name__)

# 预设模板
API_CONFIG_TEMPLATES = [
    {
        "name": "RunningHub 文生图（默认）",
        "provider": "runninghub",
        "function_type": "character_gen",
        "api_url": "https://www.runninghub.cn/taskcenter/synchronous/api/v1/task/submit",
        "auth_type": "bearer",
        "request_template": {
            "appId": "2035617273355964417",
            "instanceType": "default",
        },
        "is_default": True,
    },
    {
        "name": "RunningHub 动作迁移（默认）",
        "provider": "runninghub",
        "function_type": "motion_transfer",
        "api_url": "https://www.runninghub.cn/taskcenter/synchronous/api/v1/task/submit",
        "auth_type": "bearer",
        "request_template": {
            "appId": "2042597204287819777",
            "instanceType": "default",
        },
        "is_default": True,
    },
]


class ApiConfigService:
    """API 配置管理服务"""

    def create_config(
        self,
        db: Session,
        user_id: str | None,
        name: str,
        provider: str,
        function_type: str,
        api_url: str = "",
        auth_type: str = "bearer",
        auth_config: dict | None = None,
        request_template: dict | None = None,
        priority: int = 0,
        is_active: bool = True,
        is_default: bool = False,
    ) -> ApiConfig:
        """创建 API 配置"""
        config = ApiConfig(
            user_id=user_id,
            name=name,
            provider=provider,
            function_type=function_type,
            api_url=api_url,
            auth_type=auth_type,
            auth_config=json.dumps(auth_config or {}, ensure_ascii=False),
            request_template=json.dumps(request_template or {}, ensure_ascii=False),
            priority=priority,
            is_active=is_active,
            is_default=is_default,
        )
        db.add(config)
        db.commit()
        db.refresh(config)
        return config

    def get_config(self, db: Session, config_id: str) -> ApiConfig | None:
        """获取配置详情"""
        return db.query(ApiConfig).filter(ApiConfig.id == config_id).first()

    def list_configs(
        self,
        db: Session,
        user_id: str | None = None,
        function_type: str | None = None,
        is_active: bool | None = None,
        params: PaginationParams | None = None,
    ) -> tuple[Sequence[ApiConfig], int]:
        """获取配置列表"""
        query = select(ApiConfig)
        if user_id:
            query = query.filter(ApiConfig.user_id == user_id)
        if function_type:
            query = query.filter(ApiConfig.function_type == function_type)
        if is_active is not None:
            query = query.filter(ApiConfig.is_active == is_active)
        query = query.order_by(ApiConfig.priority.desc(), ApiConfig.created_at.desc())
        params = params or PaginationParams()
        return paginate(query, params, db)

    def update_config(
        self,
        db: Session,
        config: ApiConfig,
        update_data: dict,
    ) -> ApiConfig:
        """更新配置"""
        for key, value in update_data.items():
            if value is not None and hasattr(config, key):
                if key in ("auth_config", "request_template") and isinstance(value, dict):
                    value = json.dumps(value, ensure_ascii=False)
                setattr(config, key, value)

        db.commit()
        db.refresh(config)
        return config

    def delete_config(self, db: Session, config: ApiConfig) -> None:
        """删除配置"""
        db.delete(config)
        db.commit()

    def activate_config(self, db: Session, config: ApiConfig) -> ApiConfig:
        """激活配置"""
        config.is_active = True
        db.commit()
        db.refresh(config)
        return config

    def deactivate_config(self, db: Session, config: ApiConfig) -> ApiConfig:
        """停用配置"""
        config.is_active = False
        db.commit()
        db.refresh(config)
        return config

    def get_config_stats(self, db: Session, config_id: str) -> dict:
        """获取配置调用统计"""
        config = self.get_config(db, config_id)
        if not config:
            raise ValueError("配置不存在")

        total_calls = config.success_count + config.fail_count
        success_rate = (
            (config.success_count / total_calls * 100) if total_calls > 0 else 0
        )

        return {
            "id": config.id,
            "name": config.name,
            "success_count": config.success_count,
            "fail_count": config.fail_count,
            "total_calls": total_calls,
            "success_rate": round(success_rate, 2),
            "avg_response_ms": config.avg_response_ms,
            "health_status": config.health_status,
            "last_health_check": config.last_health_check,
        }

    def get_templates(self) -> list[dict]:
        """获取预设模板列表"""
        return API_CONFIG_TEMPLATES

    def init_default_configs(self, db: Session) -> None:
        """初始化默认 API 配置"""
        for template in API_CONFIG_TEMPLATES:
            existing = (
                db.query(ApiConfig)
                .filter(
                    ApiConfig.name == template["name"],
                    ApiConfig.user_id.is_(None),
                )
                .first()
            )
            if not existing:
                self.create_config(
                    db=db,
                    user_id=None,
                    name=template["name"],
                    provider=template["provider"],
                    function_type=template["function_type"],
                    api_url=template["api_url"],
                    auth_type=template["auth_type"],
                    request_template=template["request_template"],
                    is_default=template.get("is_default", False),
                )
                logger.info(f"Initialized default API config: {template['name']}")


def get_api_config_service() -> ApiConfigService:
    return ApiConfigService()
