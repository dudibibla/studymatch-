from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional
from app.models.ml.user_preference_weights import UserPreferenceWeights

from app.db import get_db
from app.models.user.user import User
from app.models.profile.student_profile import StudentProfile
from app.models.profile.student_answer import StudentAnswer
from app.schemas.student_answers import StudentAnswersSubmit
from app.schemas.student_profile import StudentProfileCreate, StudentProfileOut


def _get_or_create_weights(db: Session, user_id: int) -> UserPreferenceWeights:
    w = db.query(UserPreferenceWeights).filter(UserPreferenceWeights.user_id == user_id).first()
    if w:
        return w
    w = UserPreferenceWeights(user_id=user_id)  # defaults 1.0
    db.add(w)
    db.commit()
    db.refresh(w)
    return w


router = APIRouter()

@router.get("/{user_id}", response_model=StudentProfileOut)
def get_profile(user_id: int, db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

@router.post("", response_model=StudentProfileOut)
def upsert_profile(payload: StudentProfileCreate, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == payload.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    existing = db.query(StudentProfile).filter(StudentProfile.user_id == payload.user_id).first()
    if existing:
        for k, v in payload.model_dump(exclude_unset=True).items():
            setattr(existing, k, v)
        db.commit()
        db.refresh(existing)
        return existing

    profile = StudentProfile(**payload.model_dump())
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile


COG = ["COG_1", "COG_2", "COG_3"]
COMM = ["COMM_1", "COMM_2", "COMM_3"]
SOC = ["SOC_1", "SOC_2", "SOC_3"]
MOT = ["MOT_1", "MOT_2", "MOT_3"]
ALL_CODES = set(COG + COMM + SOC + MOT)

def _avg(ans: dict[str, int], codes: list[str]) -> float:
    return sum(ans[c] for c in codes) / len(codes)

@router.post("/{user_id}/answers")
def submit_answers(user_id: int, payload: StudentAnswersSubmit, db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()
    if not profile:
        raise HTTPException(status_code=409, detail="Create profile first")

    answers = payload.answers

    unknown = [k for k in answers.keys() if k not in ALL_CODES]
    if unknown:
        raise HTTPException(status_code=400, detail=f"Unknown question codes: {unknown}")

    missing = [c for c in ALL_CODES if c not in answers]
    if missing:
        raise HTTPException(status_code=400, detail=f"Missing question codes: {missing}")

    for k, v in answers.items():
        if not isinstance(v, int) or v < 1 or v > 4:
            raise HTTPException(status_code=400, detail=f"Invalid value for {k}: {v} (must be 1..4)")

    # Replace all answers for this user (simple MVP)
    db.query(StudentAnswer).filter(StudentAnswer.user_id == user_id).delete()
    db.add_all([StudentAnswer(user_id=user_id, question_code=k, value=v) for k, v in answers.items()])

    # Compute 4 traits
    profile.cognitive_style = _avg(answers, COG)
    profile.communication_style = _avg(answers, COMM)
    profile.social_style = _avg(answers, SOC)
    profile.motivation_style = _avg(answers, MOT)

    db.commit()
    db.refresh(profile)

    return {
        "user_id": user_id,
        "computed_traits": {
            "cognitive_style": profile.cognitive_style,
            "communication_style": profile.communication_style,
            "social_style": profile.social_style,
            "motivation_style": profile.motivation_style,
        }
    }


#--------------------------------------

@router.get("/{user_id}/suggestions")
def get_suggestions(
    user_id: int,
    limit: int = 10,
    same_institution: bool = True,
    same_department: bool = True,
    db: Session = Depends(get_db),
):
    me = db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()
    if not me:
        raise HTTPException(status_code=404, detail="Profile not found")

    if None in (me.cognitive_style, me.communication_style, me.social_style, me.motivation_style):
        raise HTTPException(status_code=409, detail="Submit answers first to compute traits")

    weights = _get_or_create_weights(db, user_id)

    q = db.query(StudentProfile).filter(StudentProfile.user_id != user_id)

    # סינון בסיסי (כמו שיש לך)
    if same_institution:
        q = q.filter(StudentProfile.institution == me.institution)
    if same_department:
        q = q.filter(StudentProfile.department == me.department)

    # ✅ סינון “חובה” לתואר (כמו שאמרת)
    q = q.filter(StudentProfile.degree_type == me.degree_type)

    # רק מי שיש לו traits
    q = q.filter(
        StudentProfile.cognitive_style.isnot(None),
        StudentProfile.communication_style.isnot(None),
        StudentProfile.social_style.isnot(None),
        StudentProfile.motivation_style.isnot(None),
    )

    candidates = q.all()

    def score(p: StudentProfile) -> float:
        # 1) Traits similarity 0..1
        trait_diff = (
            abs(me.cognitive_style - p.cognitive_style)
            + abs(me.communication_style - p.communication_style)
            + abs(me.social_style - p.social_style)
            + abs(me.motivation_style - p.motivation_style)
        )
        traits_sim = max(0.0, 1.0 - (trait_diff / 12.0))

        # 2) בסיסי (0/1)
        inst_sim = 1.0 if me.institution == p.institution else 0.0
        dept_sim = 1.0 if me.department == p.department else 0.0
        year_sim = 1.0 if me.year_of_study == p.year_of_study else 0.0

        w_traits = float(weights.w_traits)
        w_inst = float(weights.w_institution)
        w_dept = float(weights.w_department)
        w_year = float(weights.w_year)

        denom = (w_traits + w_inst + w_dept + w_year) or 1.0
        return (w_traits * traits_sim + w_inst * inst_sim + w_dept * dept_sim + w_year * year_sim) / denom

    ranked = sorted(
        [{"user_id": p.user_id, "profile_id": p.id, "score": score(p)} for p in candidates],
        key=lambda x: x["score"],
        reverse=True,
    )[: max(1, min(limit, 50))]

    return {"for_user_id": user_id, "count": len(ranked), "results": ranked}
