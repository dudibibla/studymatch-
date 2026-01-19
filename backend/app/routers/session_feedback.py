from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db import get_db
from app.models.ml.session_feedback import SessionFeedback
from app.models.ml.user_preference_weights import UserPreferenceWeights
from app.models.matching.match_session import MatchSession
from app.schemas.session_feedback import SessionFeedbackCreate, SessionFeedbackOut

router = APIRouter()


def _parse_tags(tags: str | None) -> list[str]:
    if not tags:
        return []
    return [t.strip().lower() for t in tags.split(",") if t.strip()]


def _get_or_create_weights(db: Session, user_id: int) -> UserPreferenceWeights:
    w = db.query(UserPreferenceWeights).filter(UserPreferenceWeights.user_id == user_id).first()
    if w:
        return w
    w = UserPreferenceWeights(user_id=user_id)  # defaults 1.0
    db.add(w)
    db.commit()
    db.refresh(w)
    return w


def _apply_learning(db: Session, from_user_id: int, rating: int, tags: list[str]):
    if not tags:
        return

    # delta קטן - MVP
    if rating <= 2:
        delta = 0.25
    elif rating == 3:
        delta = 0.10
    else:
        delta = 0.0

    if delta == 0.0:
        return

    w = _get_or_create_weights(db, from_user_id)

    # מיפוי tags -> שדות
    for t in tags:
        if t in ("traits", "questionnaire", "styles"):
            w.w_traits = min(3.0, w.w_traits + delta)
        elif t in ("department", "dept"):
            w.w_department = min(3.0, w.w_department + delta)
        elif t in ("year", "study_year"):
            w.w_year = min(3.0, w.w_year + delta)
        elif t in ("institution", "college"):
            w.w_institution = min(3.0, w.w_institution + delta)

    w.updated_at = datetime.now(timezone.utc)
    db.commit()


@router.post("", response_model=SessionFeedbackOut)
def create_feedback(payload: SessionFeedbackCreate, db: Session = Depends(get_db)):
    # ודא session קיים
    s = db.query(MatchSession).filter(MatchSession.id == payload.session_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Session not found")

    # ודא שמשתמשים הם משתתפים בסשן
    req = s.match_request
    participants = {req.requester_user_id, req.target_user_id}

    if payload.from_user_id not in participants:
        raise HTTPException(status_code=403, detail="from_user_id is not a participant")
    if payload.to_user_id not in participants:
        raise HTTPException(status_code=403, detail="to_user_id is not a participant")
    if payload.from_user_id == payload.to_user_id:
        raise HTTPException(status_code=400, detail="Cannot give feedback to yourself")

    # (אופציונלי) רק אחרי confirmed/closed
    if s.status not in ("confirmed", "closed"):
        raise HTTPException(status_code=409, detail="Feedback allowed only for confirmed/closed sessions")

    # מוודא שאין פידבק כפול מאותו from_user
    existing = db.query(SessionFeedback).filter(
        SessionFeedback.session_id == payload.session_id,
        SessionFeedback.from_user_id == payload.from_user_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Feedback already submitted for this session by this user")

    fb = SessionFeedback(**payload.model_dump())
    db.add(fb)
    db.commit()
    db.refresh(fb)

    # ✅ למידה: עדכון weights לפי tags + rating
    tags = _parse_tags(payload.tags)
    _apply_learning(db, payload.from_user_id, payload.rating, tags)

    return fb


@router.get("/{session_id}", response_model=list[SessionFeedbackOut])
def get_feedback_for_session(session_id: int, db: Session = Depends(get_db)):
    return db.query(SessionFeedback).filter(SessionFeedback.session_id == session_id).all()
