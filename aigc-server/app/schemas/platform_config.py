from pydantic import BaseModel, Field


class PlatformConfigCreate(BaseModel):
    provider: str = Field(min_length=1, max_length=50)
    api_key: str = ""
    base_url: str = ""


class PlatformConfigUpdate(BaseModel):
    api_key: str | None = None
    base_url: str | None = None
    is_active: bool | None = None


class PlatformConfigResponse(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    provider: str
    api_key: str
    base_url: str
    is_active: bool
    created_at: str
    updated_at: str