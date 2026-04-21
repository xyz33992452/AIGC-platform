from datetime import datetime

from pydantic import BaseModel, Field


class CharacterGenRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=2000)
    reference_images: list[str] = []
    style: str = "realistic"
    aspect_ratio: str = "1:1"
    character_id: str | None = None


class MotionTransferRequest(BaseModel):
    character_id: str | None = None
    character_image_url: str | None = Field(default=None)
    motion_video_url: str | None = Field(default=None)
    prompt: str = ""


class GenerationTaskResponse(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    user_id: str
    task_type: str
    status: str
    input_params: str
    character_id: str | None = None
    api_config_id: str | None = None
    result_url: str
    result_thumbnail: str
    error_message: str
    credits_cost: int
    runninghub_task_id: str
    started_at: datetime | None = None
    completed_at: datetime | None = None
    created_at: datetime
    updated_at: datetime
