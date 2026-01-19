from pydantic import BaseModel
from typing import Optional, Literal

MatchStatus = Literal["pending", "accepted", "declined", "canceled"]


class MatchRequestCreate(BaseModel):
    requester_user_id: int
    target_user_id: int
    course: Optional[str] = None
    topic: Optional[str] = None


class MatchRequestRespond(BaseModel):
    actor_user_id: int
    action: Literal["accept", "decline"]


class MatchRequestCancel(BaseModel):
    actor_user_id: int


class MatchRequestOut(BaseModel):
    id: int
    requester_user_id: int
    target_user_id: int
    status: MatchStatus
    course: Optional[str] = None
    topic: Optional[str] = None

    class Config:
        from_attributes = True
