from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db import get_db
from app.models.user.user import User
from app.models.matching.match_request import MatchRequest
from app.schemas.match_request import MatchRequestCreate, MatchRequestOut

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
    if exists:
        return exists

    req = MatchRequest(**payload.model_dump())
    db.add(req)
    db.commit()
    db.refresh(req)
    return req

@router.get("/sent/{user_id}", response_model=list[MatchRequestOut])
def list_sent(user_id: int, db: Session = Depends(get_db)):
    return db.query(MatchRequest).filter(MatchRequest.requester_user_id == user_id).all()

@router.get("/received/{user_id}", response_model=list[MatchRequestOut])
def list_received(user_id: int, db: Session = Depends(get_db)):
    return db.query(MatchRequest).filter(MatchRequest.target_user_id == user_id).all()
