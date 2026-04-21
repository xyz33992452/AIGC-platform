from typing import TypeVar, Sequence

from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from app.config import settings

T = TypeVar("T")


class PaginationParams:
    """分页参数"""

    def __init__(self, page: int = 1, page_size: int | None = None):
        self.page = max(1, page)
        self.page_size = min(
            page_size or settings.DEFAULT_PAGE_SIZE,
            settings.MAX_PAGE_SIZE,
        )

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size

    @property
    def limit(self) -> int:
        return self.page_size


class PaginatedResponse:
    """分页响应"""

    def __init__(
        self,
        items: Sequence,
        total: int,
        page: int,
        page_size: int,
    ):
        self.items = items
        self.total = total
        self.page = page
        self.page_size = page_size
        self.total_pages = (total + page_size - 1) // page_size if page_size > 0 else 0

    def to_dict(self) -> dict:
        return {
            "items": self.items,
            "total": self.total,
            "page": self.page,
            "page_size": self.page_size,
            "total_pages": self.total_pages,
        }


def paginate(
    query: Select,
    params: PaginationParams,
    db: Session,
) -> tuple[Sequence, int]:
    """
    对 SQLAlchemy 查询进行分页
    返回 (items, total_count)
    """
    # 计算总数
    count_query = select(func.count()).select_from(query.subquery())
    total = db.execute(count_query).scalar() or 0

    # 应用分页
    paginated_query = query.offset(params.offset).limit(params.limit)
    items = db.execute(paginated_query).scalars().all()

    return items, total
