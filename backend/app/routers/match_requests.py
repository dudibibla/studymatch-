from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Optional

from app.db import get_db
from app.models.user.user import User
from app.models.matching.match_request import MatchRequest
from app.schemas.match_request import (
    MatchRequestCreate,
    MatchRequestOut,
    MatchRequestRespond,
    MatchRequestCancel,
)

router = APIRouter()


@router.post("", response_model=MatchRequestOut)
def create_request(payload: MatchRequestCreate, db: Session = Depends(get_db)):
    if payload.requester_user_id == payload.target_user_id:
        raise HTTPException(status_code=400, detail="Cannot request yourself")

    r = db.query(User).filter(User.id == payload.requester_user_id).first()
    t = db.query(User).filter(User.id == payload.target_user_id).first()
    if not r or not t:
        raise HTTPException(status_code=404, detail="User not found")

    exists = db.query(MatchRequest).filter(
        MatchRequest.requester_user_id == payload.requester_user_id,
        MatchRequest.target_user_id == payload.target_user_id,
    ).first()

    # ✅ פה השינוי: אם יש pending → עושים UPDATE לקורס/נושא ואז מחזירים
    if exists:
        if exists.status == "pending":
            if payload.course is not None:
                exists.course = payload.course
            if payload.topic is not None:
                exists.topic = payload.topic
            db.commit()
            db.refresh(exists)
        return exists

    req = MatchRequest(
        requester_user_id=payload.requester_user_id,
        target_user_id=payload.target_user_id,
        course=payload.course,
        topic=payload.topic,
        status="pending",
    )

    db.add(req)
    db.commit()
    db.refresh(req)
    return req


@router.get("/sent/{user_id}", response_model=list[MatchRequestOut])
def list_sent(user_id: int, status: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(MatchRequest).filter(MatchRequest.requester_user_id == user_id)
    if status:
        q = q.filter(MatchRequest.status == status)
    return q.all()


@router.get("/received/{user_id}", response_model=list[MatchRequestOut])
def list_received(user_id: int, status: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(MatchRequest).filter(MatchRequest.target_user_id == user_id)
    if status:
        q = q.filter(MatchRequest.status == status)
    return q.all()


@router.patch("/{request_id}/respond", response_model=MatchRequestOut)
def respond(request_id: int, payload: MatchRequestRespond, db: Session = Depends(get_db)):
    req = db.query(MatchRequest).filter(MatchRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")

    if payload.actor_user_id != req.target_user_id:
        raise HTTPException(status_code=403, detail="Only target user can respond")

    if req.status != "pending":
        raise HTTPException(status_code=409, detail=f"Cannot respond when status is '{req.status}'")

    req.status = "accepted" if payload.action == "accept" else "declined"
    db.commit()
    db.refresh(req)
    return req


@router.patch("/{request_id}/cancel", response_model=MatchRequestOut)
def cancel(request_id: int, payload: MatchRequestCancel, db: Session = Depends(get_db)):
    req = db.query(MatchRequest).filter(MatchRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")

    if payload.actor_user_id != req.requester_user_id:
        raise HTTPException(status_code=403, detail="Only requester can cancel")

    if req.status != "pending":
        raise HTTPException(status_code=409, detail=f"Cannot cancel when status is '{req.status}'")

    req.status = "canceled"
    db.commit()
    db.refresh(req)
    return req
