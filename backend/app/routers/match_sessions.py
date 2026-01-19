from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db import get_db
from app.models.matching.match_session import MatchSession
from app.models.matching.match_request import MatchRequest

from app.schemas.match_session import (
    MatchSessionCreate,
    MatchSessionUpdate,
    MatchSessionActor,
    MatchSessionClose,
    MatchSessionOut,
)

router = APIRouter()


def _participants(req: MatchRequest) -> tuple[int, int]:
    return req.requester_user_id, req.target_user_id


def _get_session_or_404(db: Session, session_id: int) -> MatchSession:
    s = db.query(MatchSession).filter(MatchSession.id == session_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Session not found")
    return s


@router.post("", response_model=MatchSessionOut)
def create_session(payload: MatchSessionCreate, db: Session = Depends(get_db)):
    req = db.query(MatchRequest).filter(MatchRequest.id == payload.match_request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="MatchRequest not found")

    if req.status != "accepted":
        raise HTTPException(status_code=409, detail=f"Cannot create session when request status is '{req.status}'")

    existing = db.query(MatchSession).filter(MatchSession.match_request_id == payload.match_request_id).first()
    if existing:
        return existing

    s = MatchSession(match_request_id=payload.match_request_id, status="open")
    db.add(s)
    db.commit()
    db.refresh(s)
    return s


@router.get("/{session_id}", response_model=MatchSessionOut)
def get_session(session_id: int, db: Session = Depends(get_db)):
    return _get_session_or_404(db, session_id)


@router.patch("/{session_id}", response_model=MatchSessionOut)
def update_session(session_id: int, payload: MatchSessionUpdate, db: Session = Depends(get_db)):
    s = _get_session_or_404(db, session_id)

    if s.status == "closed":
        raise HTTPException(status_code=409, detail="Cannot update closed session")

    # שינוי הצעה -> מאפס אישורים
    if payload.proposed_time is not None:
        s.proposed_time = payload.proposed_time
        s.requester_confirmed = False
        s.target_confirmed = False
        s.confirmed_at = None
        if s.status == "confirmed":
            s.status = "open"

    if payload.proposed_place is not None:
        s.proposed_place = payload.proposed_place
        s.requester_confirmed = False
        s.target_confirmed = False
        s.confirmed_at = None
        if s.status == "confirmed":
            s.status = "open"

    db.commit()
    db.refresh(s)
    return s


@router.post("/{session_id}/confirm", response_model=MatchSessionOut)
def confirm_session(session_id: int, payload: MatchSessionActor, db: Session = Depends(get_db)):
    s = _get_session_or_404(db, session_id)
    if s.status == "closed":
        raise HTTPException(status_code=409, detail="Session is closed")

    req = s.match_request
    requester_id, target_id = _participants(req)

    if payload.actor_user_id not in (requester_id, target_id):
        raise HTTPException(status_code=403, detail="Only participants can confirm")

    if not s.proposed_time or not s.proposed_place:
        raise HTTPException(status_code=409, detail="Cannot confirm without proposed_time and proposed_place")

    if payload.actor_user_id == requester_id:
        s.requester_confirmed = True
    else:
        s.target_confirmed = True

    if s.requester_confirmed and s.target_confirmed:
        s.status = "confirmed"
        s.confirmed_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(s)
    return s


@router.post("/{session_id}/decline-proposal", response_model=MatchSessionOut)
def decline_proposal(session_id: int, payload: MatchSessionActor, db: Session = Depends(get_db)):
    s = _get_session_or_404(db, session_id)
    if s.status == "closed":
        raise HTTPException(status_code=409, detail="Session is closed")

    req = s.match_request
    requester_id, target_id = _participants(req)

    if payload.actor_user_id not in (requester_id, target_id):
        raise HTTPException(status_code=403, detail="Only participants can decline")

    # איפוס ההצעה והאישורים
    s.proposed_time = None
    s.proposed_place = None
    s.requester_confirmed = False
    s.target_confirmed = False
    s.confirmed_at = None
    s.status = "open"

    db.commit()
    db.refresh(s)
    return s


@router.post("/{session_id}/close", response_model=MatchSessionOut)
def close_session(session_id: int, payload: MatchSessionClose, db: Session = Depends(get_db)):
    s = _get_session_or_404(db, session_id)

    req = s.match_request
    requester_id, target_id = _participants(req)

    if payload.actor_user_id not in (requester_id, target_id):
        raise HTTPException(status_code=403, detail="Only participants can close")

    if s.status == "closed":
        return s

    s.status = "closed"
    s.closed_at = datetime.now(timezone.utc)
    s.close_reason = payload.close_reason

    db.commit()
    db.refresh(s)
    return s
