from datetime import datetime

from pydantic import BaseModel, Field


class UserResponse(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    phone: str | None = None
    email: str | None = None
    nickname: str
    avatar_url: str
    bio: str
    role: str
    membership_tier: str
    membership_expires_at: datetime | None = None
    credits_balance: int
    status: str
    created_at: datetime


class UserUpdate(BaseModel):
    nickname: str | None = Field(default=None, max_length=50)
    avatar_url: str | None = Field(default=None, max_length=500)
    bio: str | None = None
    phone: str | None = Field(default=None, max_length=20)
