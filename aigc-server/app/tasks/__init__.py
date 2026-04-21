"""
Huey 任务注册模块

此文件用于 Huey consumer 启动时导入所有任务模块，
确保任务正确注册到 Huey 实例中。
"""

# 导入 huey 实例
from app.tasks.huey_app import huey

# 导入所有任务模块以注册任务（通过 @huey.task() 装饰器）
from app.tasks import generation_tasks
from app.tasks import video_tasks

# 导出 huey 实例供 huey_consumer 使用
__all__ = ['huey']