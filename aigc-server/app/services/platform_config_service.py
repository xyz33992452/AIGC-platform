import logging
from typing import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.platform_config import PlatformConfig

logger = logging.getLogger(__name__)


# 预设平台
DEFAULT_PLATFORMS = [
    {
        "provider": "runninghub",
        "base_url": "https://www.runninghub.cn",
    },
]


class PlatformConfigService:
    """平台配置管理服务"""

    def get_config(self, db: Session, provider: str) -> PlatformConfig | None:
        """获取指定平台的配置"""
        return db.query(PlatformConfig).filter(PlatformConfig.provider == provider).first()

    def list_configs(self, db: Session) -> list[PlatformConfig]:
        """获取所有平台配置"""
        return db.query(PlatformConfig).all()

    def create_config(
        self,
        db: Session,
        provider: str,
        api_key: str = "",
        base_url: str = "",
    ) -> PlatformConfig:
        """创建平台配置"""
        config = PlatformConfig(
            provider=provider,
            api_key=api_key,
            base_url=base_url,
            is_active="true",
        )
        db.add(config)
        db.commit()
        db.refresh(config)
        return config

    def update_config(
        self,
        db: Session,
        config: PlatformConfig,
        api_key: str | None = None,
        base_url: str | None = None,
        is_active: bool | None = None,
    ) -> PlatformConfig:
        """更新平台配置"""
        if api_key is not None:
            config.api_key = api_key
        if base_url is not None:
            config.base_url = base_url
        if is_active is not None:
            config.is_active = "true" if is_active else "false"
        db.commit()
        db.refresh(config)
        return config

    def init_default_platforms(self, db: Session) -> None:
        """初始化默认平台配置"""
        for platform in DEFAULT_PLATFORMS:
            existing = self.get_config(db, platform["provider"])
            if not existing:
                self.create_config(
                    db=db,
                    provider=platform["provider"],
                    base_url=platform["base_url"],
                )
                logger.info(f"Initialized platform config: {platform['provider']}")


def get_platform_config_service() -> PlatformConfigService:
    return PlatformConfigService()