"""
清理异常的生成任务状态
- 将没有 runninghub_task_id 的 "processing" 任务标记为失败
- 将超过 24 小时仍未完成的任务标记为失败
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from datetime import datetime, timedelta
from app.core.database import SessionLocal
from app.models.generation_task import GenerationTask

def cleanup_tasks():
    db = SessionLocal()
    try:
        now = datetime.utcnow()

        # 1. 修复没有 runninghub_task_id 的 processing 任务
        orphan_tasks = db.query(GenerationTask).filter(
            GenerationTask.task_type == 'motion_transfer',
            GenerationTask.status == 'processing',
            (GenerationTask.runninghub_task_id == None) | (GenerationTask.runninghub_task_id == '')
        ).all()

        print(f"发现 {len(orphan_tasks)} 个孤儿任务（processing但无runninghub_task_id）")

        for task in orphan_tasks:
            task.status = 'failed'
            task.error_message = '任务未成功提交到RunningHub（清理脚本修复）'
            task.completed_at = now
            print(f"  - 任务 {task.id} 标记为失败")

        # 2. 修复超过24小时仍未完成的任务
        timeout_tasks = db.query(GenerationTask).filter(
            GenerationTask.task_type == 'motion_transfer',
            GenerationTask.status == 'processing',
            GenerationTask.created_at < now - timedelta(hours=24)
        ).all()

        print(f"发现 {len(timeout_tasks)} 个超时任务（processing超过24小时）")

        for task in timeout_tasks:
            task.status = 'failed'
            task.error_message = '任务执行超时（超过24小时）'
            task.completed_at = now
            print(f"  - 任务 {task.id} 标记为失败")

        # 3. 修复超时但状态为pending的任务（超过1小时）
        pending_timeout = db.query(GenerationTask).filter(
            GenerationTask.task_type == 'motion_transfer',
            GenerationTask.status == 'pending',
            GenerationTask.created_at < now - timedelta(hours=1)
        ).all()

        print(f"发现 {len(pending_timeout)} 个pending超时任务")

        for task in pending_timeout:
            task.status = 'failed'
            task.error_message = '任务未能及时处理（清理脚本修复）'
            task.completed_at = now
            print(f"  - 任务 {task.id} 标记为失败")

        db.commit()
        print("清理完成！")

        # 显示当前任务状态统计
        stats = db.query(GenerationTask).filter(
            GenerationTask.task_type == 'motion_transfer'
        ).all()

        status_counts = {}
        for t in stats:
            status_counts[t.status] = status_counts.get(t.status, 0) + 1

        print("\n当前任务状态统计:")
        for status, count in status_counts.items():
            print(f"  {status}: {count}")

    finally:
        db.close()

if __name__ == '__main__':
    cleanup_tasks()