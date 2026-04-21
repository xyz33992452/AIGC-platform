import json
import logging
from typing import Sequence

from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.models.work import Work
from app.utils.pagination import PaginationParams, paginate

logger = logging.getLogger(__name__)


class ShowcaseService:
    """作品展示服务"""

    def create_work(
        self,
        db: Session,
        user_id: str,
        title: str,
        description: str = "",
        video_url: str = "",
        cover_url: str = "",
        tags: list[str] | None = None,
        category: str = "",
        generation_task_id: str | None = None,
        is_public: bool = True,
    ) -> Work:
        """创建作品"""
        work = Work(
            user_id=user_id,
            title=title,
            description=description,
            video_url=video_url,
            cover_url=cover_url,
            tags=json.dumps(tags or [], ensure_ascii=False),
            category=category,
            generation_task_id=generation_task_id,
            is_public=is_public,
        )
        db.add(work)
        db.commit()
        db.refresh(work)
        return work

    def get_work(self, db: Session, work_id: str) -> Work | None:
        """获取作品详情"""
        work = db.query(Work).filter(Work.id == work_id).first()
        if work:
            # 增加浏览量
            work.view_count = (work.view_count or 0) + 1
            db.commit()
            db.refresh(work)
        return work

    def list_works(
        self,
        db: Session,
        category: str | None = None,
        tags: list[str] | None = None,
        user_id: str | None = None,
        is_public: bool | None = True,
        params: PaginationParams | None = None,
    ) -> tuple[Sequence[Work], int]:
        """获取作品列表"""
        query = select(Work)
        if is_public is not None:
            query = query.filter(Work.is_public == is_public)
        if category:
            query = query.filter(Work.category == category)
        if tags:
            for tag in tags:
                query = query.filter(Work.tags.contains(tag))
        if user_id:
            query = query.filter(Work.user_id == user_id)
        query = query.order_by(Work.created_at.desc())
        params = params or PaginationParams()
        return paginate(query, params, db)

    def like_work(self, db: Session, work_id: str, user_id: str) -> Work:
        """点赞作品"""
        work = db.query(Work).filter(Work.id == work_id).first()
        if not work:
            raise ValueError("作品不存在")
        work.like_count = (work.like_count or 0) + 1
        db.commit()
        db.refresh(work)
        return work

    def favorite_work(self, db: Session, work_id: str, user_id: str) -> Work:
        """收藏作品"""
        work = db.query(Work).filter(Work.id == work_id).first()
        if not work:
            raise ValueError("作品不存在")
        work.favorite_count = (work.favorite_count or 0) + 1
        db.commit()
        db.refresh(work)
        return work

    def get_tags(self, db: Session, limit: int = 50) -> list[str]:
        """获取所有标签列表"""
        works = db.query(Work).filter(Work.tags != "[]").all()
        tag_set = set()
        for work in works:
            try:
                tags = json.loads(work.tags)
                if isinstance(tags, list):
                    tag_set.update(tags)
            except (json.JSONDecodeError, TypeError):
                continue
        return sorted(list(tag_set))[:limit]


def get_showcase_service() -> ShowcaseService:
    return ShowcaseService()
