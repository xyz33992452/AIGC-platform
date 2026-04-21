from pydantic import BaseModel


class CommonResponse(BaseModel):
    """统一 API 响应格式"""
    code: int = 200
    message: str = "success"
    data: dict | list | None = None
