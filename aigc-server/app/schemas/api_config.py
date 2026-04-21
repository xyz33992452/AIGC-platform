from datetime import datetime

from pydantic import BaseModel, Field


class ApiConfigCreate(BaseModel):
    name: str = Field(max_length=100)
    provider: str = "runninghub"
    function_type: str
    api_url: str = ""
    auth_type: str = "bearer"
    auth_config: dict = {}
    request_template: dict = {}
    priority: int = 0
    is_active: bool = True
    is_default: bool = False


class ApiConfigUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=100)
    provider: str | None = None
    function_type: str | None = None
    api_url: str | None = None
    auth_type: str | None = None
    auth_config: dict | None = None
    request_template: dict | None = None
    priority: int | None = None
    is_active: bool | None = None
    is_default: bool | None = None


class ApiConfigResponse(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    user_id: str | None = None
    name: str
    provider: str
    function_type: str
    api_url: str
    auth_type: str
    auth_config: str
    request_template: str
    priority: int
    is_active: bool
    is_default: bool
    success_count: int
    fail_count: int
    avg_response_ms: int
    last_health_check: datetime | None = None
    health_status: str
    created_at: datetime
    updated_at: datetime


class ApiConfigStatsResponse(BaseModel):
    id: str
    name: str
    success_count: int
    fail_count: int
    avg_response_ms: int
    health_status: str
    last_health_check: datetime | None = None
