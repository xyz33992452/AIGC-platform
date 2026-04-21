from datetime import datetime

from pydantic import BaseModel


class WorkResponse(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    user_id: str
    title: str
    description: str
    video_url: str
    cover_url: str
    tags: str
    category: str
    generation_task_id: str | None = None
    is_public: bool
    like_count: int
    favorite_count: int
    view_count: int
    created_at: datetime
    updated_at: datetime


class WorkListResponse(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    user_id: str
    title: str
    description: str
    cover_url: str
    tags: str
    category: str
    is_public: bool
    like_count: int
    favorite_count: int
    view_count: int
    created_at: datetime
