from datetime import datetime

from pydantic import BaseModel


class VideoTaskCreate(BaseModel):
    input_url: str = ""
    params: dict = {}


class VideoTaskResponse(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    user_id: str
    task_type: str
    status: str
    input_url: str
    output_url: str
    params: str
    error_message: str
    credits_cost: int
    created_at: datetime
    completed_at: datetime | None = None
