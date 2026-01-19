from __future__ import annotations

from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class MatchSessionCreate(BaseModel):
    match_request_id: int


class MatchSessionUpdate(BaseModel):
    proposed_time: Optional[datetime] = None
    proposed_place: Optional[str] = None


class MatchSessionActor(BaseModel):
    actor_user_id: int


class MatchSessionClose(BaseModel):
    actor_user_id: int
    close_reason: Optional[str] = None


class MatchSessionOut(BaseModel):
    id: int
    match_request_id: int
    status: str
    proposed_time: Optional[datetime] = None
    proposed_place: Optional[str] = None

    requester_confirmed: bool
    target_confirmed: bool
    confirmed_at: Optional[datetime] = None

    closed_at: Optional[datetime] = None
    close_reason: Optional[str] = None

    class Config:
        from_attributes = True
