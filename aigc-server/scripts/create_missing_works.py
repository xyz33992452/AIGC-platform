"""
为已完成的动作迁移任务补充创建作品记录
"""
import sys
import os
import json
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import SessionLocal
from app.models.generation_task import GenerationTask
from app.models.work import Work
from app.services.showcase_service import get_showcase_service

def create_missing_works():
    db = SessionLocal()
    try:
        # 查找所有已完成但没有作品的动作迁移任务
        completed_tasks = db.query(GenerationTask).filter(
            GenerationTask.task_type == 'motion_transfer',
            GenerationTask.status == 'completed',
            GenerationTask.result_url != None,
            GenerationTask.result_url != ''
        ).all()

        print(f"找到 {len(completed_tasks)} 个已完成的动作迁移任务")

        created_count = 0
        for task in completed_tasks:
            # 检查是否已存在作品
            existing_work = db.query(Work).filter(
                Work.generation_task_id == task.id
            ).first()

            if existing_work:
                print(f"  任务 {task.id} 已有作品，跳过")
                continue

            if not task.result_url:
                print(f"  任务 {task.id} 没有结果URL，跳过")
                continue

            # 创建作品
            try:
                showcase_service = get_showcase_service()
                input_params = json.loads(task.input_params) if task.input_params else {}

                tags = ["动作迁移"]
                if input_params.get("prompt"):
                    tags.append(input_params.get("prompt")[:20])

                work = showcase_service.create_work(
                    db=db,
                    user_id=task.user_id,
                    title=f"动作迁移作品 {task.id[:8]}",
                    description=input_params.get("prompt", "") or "AI动作迁移生成",
                    video_url=task.result_url,
                    cover_url=task.result_url,
                    tags=tags,
                    category="motion_transfer",
                    generation_task_id=task.id,
                    is_public=True,
                )
                print(f"  ✓ 为任务 {task.id} 创建作品 {work.id}")
                created_count += 1
            except Exception as e:
                print(f"  ✗ 为任务 {task.id} 创建作品失败: {e}")

        print(f"\n完成！创建了 {created_count} 个作品")

    finally:
        db.close()

if __name__ == '__main__':
    create_missing_works()