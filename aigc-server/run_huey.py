"""启动 Huey worker"""
import sys
import os

# 确保 app 模块可以被导入
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from huey.consumer import Consumer
from app.tasks.huey_app import huey

# 导入任务模块以注册任务
from app.tasks import generation_tasks
from app.tasks import video_tasks

print("Starting Huey worker...")
print(f"Huey name: {huey.name}")
print(f"Database: {huey.storage.filename}")

consumer = Consumer(huey, workers=2, worker_type='thread')
consumer.run()