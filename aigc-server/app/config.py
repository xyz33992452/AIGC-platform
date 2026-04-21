import secrets
from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """应用配置管理"""

    # 数据库
    DATABASE_URL: str = "sqlite:///./aigc_platform.db"

    # JWT 安全
    SECRET_KEY: str = secrets.token_urlsafe(32)
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    # RunningHub API
    RUNNINGHUB_API_KEY: str = ""
    RUNNINGHUB_BASE_URL: str = "https://www.runninghub.cn"
    RUNNINGHUB_CHARACTER_APP_ID: str = "2035617273355964417"
    RUNNINGHUB_MOTION_APP_ID: str = "2042597204287819777"

    # MinIO 对象存储
    MINIO_ENDPOINT: str = "localhost:9000"
    MINIO_ACCESS_KEY: str = "minioadmin"
    MINIO_SECRET_KEY: str = "minioadmin"
    MINIO_BUCKET: str = "aigc-platform"
    MINIO_SECURE: bool = False

    # 文件上传限制 (50MB)
    MAX_UPLOAD_SIZE: int = 50 * 1024 * 1024

    # Huey 任务队列 - 使用绝对路径确保一致性
    HUEY_DB_PATH: str = "E:/workSpace/Trae_work_space/aigc-platform/aigc-server/huey_tasks.db"

    # FFmpeg
    FFMPEG_PATH: str = "ffmpeg"
    FFPROBE_PATH: str = "ffprobe"

    # 分页默认值
    DEFAULT_PAGE_SIZE: int = 20
    MAX_PAGE_SIZE: int = 100

    # 新用户赠送积分
    NEW_USER_CREDITS: int = 100

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "case_sensitive": True,
    }


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
