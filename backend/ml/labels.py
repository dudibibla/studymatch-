from __future__ import annotations

from matching.models import MatchSession
from feedback.models import SessionFeedback


def _find_session_between_users(user_a, user_b):
    session = MatchSession.objects.filter(
        match_request__requester=user_a,
        match_request__target=user_b,
    ).first()

    if session:
        return session

    return MatchSession.objects.filter(
        match_request__requester=user_b,
        match_request__target=user_a,
    ).first()


def build_label_for_pair(user_a, user_b) -> int:
    session = _find_session_between_users(user_a, user_b)
    if not session:
        return 0

    feedbacks = SessionFeedback.objects.filter(session=session)
    if not feedbacks.exists():
        return 0

    avg_rating = sum(f.rating for f in feedbacks) / feedbacks.count()
    return 1 if avg_rating >= 4 else 0