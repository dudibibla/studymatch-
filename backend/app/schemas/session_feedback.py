from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class SessionFeedbackCreate(BaseModel):
    session_id: int
    from_user_id: int
    to_user_id: int
    rating: int = Field(..., ge=1, le=5)

    # MVP: שולחים מחרוזת CSV, למשל: "traits,department,year"
    tags: Optional[str] = None
    comment: Optional[str] = None


class SessionFeedbackOut(BaseModel):
    id: int
    session_id: int
    from_user_id: int
    to_user_id: int
    rating: int
    tags: Optional[str]
    comment: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True
