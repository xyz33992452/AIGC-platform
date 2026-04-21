from datetime import datetime

from pydantic import BaseModel, Field


class CharacterCreate(BaseModel):
    name: str = Field(max_length=100)
    description: str = ""
    gender: str = "unknown"
    age_range: str = ""
    style_tags: list[str] = []
    reference_images: list[str] = []
    thumbnail_url: str = ""
    is_public: bool = True


class CharacterUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=100)
    description: str | None = None
    gender: str | None = None
    age_range: str | None = None
    style_tags: list[str] | None = None
    reference_images: list[str] | None = None
    thumbnail_url: str | None = None
    is_public: bool | None = None


class CharacterResponse(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    user_id: str
    name: str
    description: str
    gender: str
    age_range: str
    style_tags: str
    reference_images: str
    thumbnail_url: str
    is_public: bool
    usage_count: int
    created_at: datetime
    updated_at: datetime


class CostumeCreate(BaseModel):
    name: str = Field(max_length=100)
    category: str = "上装"
    image_url: str = ""
    thumbnail_url: str = ""
    character_ids: list[str] = []
    tags: list[str] = []


class CostumeUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=100)
    category: str | None = None
    image_url: str | None = None
    thumbnail_url: str | None = None
    character_ids: list[str] | None = None
    tags: list[str] | None = None


class CostumeResponse(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    user_id: str
    name: str
    category: str
    image_url: str
    thumbnail_url: str
    character_ids: str
    tags: str
    created_at: datetime
    updated_at: datetime


class SceneCreate(BaseModel):
    name: str = Field(max_length=100)
    category: str = "室内"
    image_url: str = ""
    thumbnail_url: str = ""
    lighting: str = ""
    atmosphere: str = ""
    color_tone: str = ""
    tags: list[str] = []


class SceneUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=100)
    category: str | None = None
    image_url: str | None = None
    thumbnail_url: str | None = None
    lighting: str | None = None
    atmosphere: str | None = None
    color_tone: str | None = None
    tags: list[str] | None = None


class SceneResponse(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    user_id: str
    name: str
    category: str
    image_url: str
    thumbnail_url: str
    lighting: str
    atmosphere: str
    color_tone: str
    tags: str
    created_at: datetime
    updated_at: datetime


class PropCreate(BaseModel):
    name: str = Field(max_length=100)
    image_url: str = ""
    thumbnail_url: str = ""
    has_transparent_bg: bool = False
    scene_ids: list[str] = []
    tags: list[str] = []


class PropUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=100)
    image_url: str | None = None
    thumbnail_url: str | None = None
    has_transparent_bg: bool | None = None
    scene_ids: list[str] | None = None
    tags: list[str] | None = None


class PropResponse(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    user_id: str
    name: str
    image_url: str
    thumbnail_url: str
    has_transparent_bg: bool
    scene_ids: str
    tags: str
    created_at: datetime
    updated_at: datetime
