import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.core.database import engine, Base
from app.core.middleware import setup_cors
from app.api.v1.auth import router as auth_router
from app.api.v1.users import router as users_router
from app.api.v1.assets import router as assets_router
from app.api.v1.generation import router as generation_router
from app.api.v1.api_config import router as api_config_router
from app.api.v1.video_process import router as video_process_router
from app.api.v1.showcase import router as showcase_router
from app.api.v1.platform_config import router as platform_config_router
from app.api.v1.admin import router as admin_router
from app.services.api_config_service import get_api_config_service
from app.services.platform_config_service import get_platform_config_service
from app.utils.storage import MinIOStorage

# 配置日志
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    # Startup
    logger.info("Starting AIGC Platform Server...")

    # 初始化数据库表
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables created/verified")

    # 创建上传目录
    upload_dir = "./data/uploads"
    os.makedirs(upload_dir, exist_ok=True)
    logger.info(f"Upload directory created: {upload_dir}")

    # 初始化 MinIO bucket
    try:
        storage = MinIOStorage()
        storage.ensure_bucket()
        logger.info(f"MinIO bucket '{settings.MINIO_BUCKET}' ensured")
    except Exception as e:
        logger.warning(f"Failed to initialize MinIO bucket: {e}")

    # 初始化默认 API 配置
    try:
        from app.core.database import SessionLocal
        db = SessionLocal()
        try:
            config_service = get_api_config_service()
            config_service.init_default_configs(db)
            logger.info("Default API configs initialized")

            # 初始化默认平台配置
            platform_service = get_platform_config_service()
            platform_service.init_default_platforms(db)
            logger.info("Default platform configs initialized")

            # 恢复未完成的动作迁移任务轮询
            try:
                from app.api.v1.generation import task_queue
                from app.models.generation_task import GenerationTask
                from app.models.platform_config import PlatformConfig

                # 获取 API Key
                platform_config = db.query(PlatformConfig).filter(
                    PlatformConfig.provider == "runninghub",
                    PlatformConfig.is_active == "true"
                ).first()
                api_key = (platform_config.api_key or "").strip() if platform_config else None

                if api_key:
                    # 查找所有正在处理且有 runninghub_task_id 的任务
                    processing_tasks = db.query(GenerationTask).filter(
                        GenerationTask.task_type == 'motion_transfer',
                        GenerationTask.status == 'processing',
                        GenerationTask.runninghub_task_id != None,
                        GenerationTask.runninghub_task_id != ''
                    ).all()

                    for task in processing_tasks:
                        task_queue.start_task_processing(task.id, task.runninghub_task_id, api_key)
                        logger.info(f"Resumed polling for task {task.id}, runninghub_task_id={task.runninghub_task_id}")

                    if processing_tasks:
                        logger.info(f"Resumed polling for {len(processing_tasks)} tasks")

            except Exception as e:
                logger.warning(f"Failed to resume task polling: {e}")

        finally:
            db.close()
    except Exception as e:
        logger.warning(f"Failed to initialize default API configs: {e}")

    logger.info("AIGC Platform Server started successfully")

    yield

    # Shutdown
    logger.info("Shutting down AIGC Platform Server...")


def create_app() -> FastAPI:
    """创建 FastAPI 应用"""
    app = FastAPI(
        title="AIGC 视频生成平台",
        description="AIGC Video Generation Platform API",
        version="1.0.0",
        lifespan=lifespan,
    )

    # 配置 CORS
    setup_cors(app)

    # 注册 v1 路由
    api_prefix = "/api/v1"
    app.include_router(auth_router, prefix=api_prefix)
    app.include_router(users_router, prefix=api_prefix)
    app.include_router(assets_router, prefix=api_prefix)
    app.include_router(generation_router, prefix=api_prefix)
    app.include_router(api_config_router, prefix=api_prefix)
    app.include_router(video_process_router, prefix=api_prefix)
    app.include_router(showcase_router, prefix=api_prefix)
    app.include_router(platform_config_router, prefix=api_prefix)
    app.include_router(admin_router, prefix=api_prefix)

    # 挂载静态文件目录（上传的文件）
    upload_dir = "./data/uploads"
    if os.path.exists(upload_dir):
        app.mount("/uploads", StaticFiles(directory=upload_dir), name="uploads")

    # 健康检查端点
    @app.get("/health", tags=["系统"])
    def health_check():
        return {
            "code": 200,
            "message": "success",
            "data": {
                "status": "healthy",
                "version": "1.0.0",
            },
        }

    return app


app = create_app()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
    )
