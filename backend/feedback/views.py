from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from matching.models import MatchSession, UserPreferenceWeights
from .models import SessionFeedback
from .serializers import SessionFeedbackCreateSerializer, SessionFeedbackOutSerializer


def _parse_tags(tags):
    if not tags:
        return []
    return [tag.strip().lower() for tag in tags.split(",") if tag.strip()]


def _get_or_create_weights(user_id):
    weights, _ = UserPreferenceWeights.objects.get_or_create(
        user_id=user_id,
        defaults={
            "w_traits": 1.0,
            "w_institution": 1.0,
            "w_department": 1.0,
            "w_year": 1.0,
        },
    )
    return weights


def _clamp(value, lo=0.25, hi=3.0):
    return max(lo, min(hi, value))


def _apply_learning(from_user_id, rating, tags):
    if not tags:
        return

    if rating >= 4:
        delta = 0.10
    elif rating <= 2:
        delta = -0.10
    else:
        return

    weights = _get_or_create_weights(from_user_id)

    for tag in tags:
        if tag in ("traits", "questionnaire", "styles"):
            weights.w_traits = _clamp(weights.w_traits + delta)
        elif tag in ("department", "dept"):
            weights.w_department = _clamp(weights.w_department + delta)
        elif tag in ("year", "study_year"):
            weights.w_year = _clamp(weights.w_year + delta)
        elif tag in ("institution", "college"):
            weights.w_institution = _clamp(weights.w_institution + delta)

    weights.updated_at = timezone.now()
    weights.save()


@api_view(["POST"])
def create_feedback(request):
    serializer = SessionFeedbackCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    session_id = serializer.validated_data["session_id"]
    to_user_id = serializer.validated_data["to_user_id"]
    rating = serializer.validated_data["rating"]
    tags = serializer.validated_data.get("tags")
    comment = serializer.validated_data.get("comment")

    try:
        session = MatchSession.objects.select_related(
            "match_request",
            "match_request__requester",
            "match_request__target",
        ).get(id=session_id)
    except MatchSession.DoesNotExist:
        return Response({"detail": "Session not found"}, status=status.HTTP_404_NOT_FOUND)

    participants = {session.match_request.requester_id, session.match_request.target_id}

    if request.user.id not in participants:
        return Response({"detail": "current user is not a participant"}, status=status.HTTP_403_FORBIDDEN)
    if to_user_id not in participants:
        return Response({"detail": "to_user_id is not a participant"}, status=status.HTTP_403_FORBIDDEN)
    if request.user.id == to_user_id:
        return Response({"detail": "Cannot give feedback to yourself"}, status=status.HTTP_400_BAD_REQUEST)

    if session.status != "closed":
        return Response(
            {"detail": "Feedback allowed only for closed sessions"},
            status=status.HTTP_409_CONFLICT,
        )

    try:
        to_user = User.objects.get(id=to_user_id)
    except User.DoesNotExist:
        return Response({"detail": "to_user_id is not a participant"}, status=status.HTTP_403_FORBIDDEN)

    existing = SessionFeedback.objects.filter(session=session, from_user=request.user).first()
    if existing:
        return Response(
            {"detail": "Feedback already submitted for this session by this user"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    feedback = SessionFeedback.objects.create(
        session=session,
        from_user=request.user,
        to_user=to_user,
        rating=rating,
        tags=tags or "",
        comment=comment or "",
    )

    _apply_learning(request.user.id, rating, _parse_tags(tags))
    return Response(SessionFeedbackOutSerializer(feedback).data, status=status.HTTP_201_CREATED)


@api_view(["GET"])
def get_feedback_for_session(request, session_id):
    try:
        session = MatchSession.objects.select_related(
            "match_request",
            "match_request__requester",
            "match_request__target",
        ).get(id=session_id)
    except MatchSession.DoesNotExist:
        return Response({"detail": "Session not found"}, status=status.HTTP_404_NOT_FOUND)

    participants = {session.match_request.requester_id, session.match_request.target_id}
    if request.user.id not in participants:
        return Response({"detail": "current user is not a participant"}, status=status.HTTP_403_FORBIDDEN)

    qs = SessionFeedback.objects.filter(session=session).order_by("id")
    return Response(SessionFeedbackOutSerializer(qs, many=True).data)
