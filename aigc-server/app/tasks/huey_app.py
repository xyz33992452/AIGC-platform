from huey import SqliteHuey

from app.config import settings

huey = SqliteHuey(
    "aigc-tasks",
    filename=settings.HUEY_DB_PATH,
)

# 注意：任务注册需要在使用时导入，避免循环导入
# 任务在 generation_tasks.py 和 video_tasks.py 中通过 @huey.task() 装饰器自动注册
