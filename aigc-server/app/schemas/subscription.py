from datetime import datetime

from pydantic import BaseModel


class CreditLogResponse(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    user_id: str
    amount: int
    balance_after: int
    type: str
    ref_type: str
    ref_id: str
    description: str
    created_at: datetime
