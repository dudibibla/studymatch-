from django.contrib.auth.models import User
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from profiles.models import StudentProfile
from .models import MatchRequest, MatchSession, UserPreferenceWeights
from .serializers import (
    MatchRequestCancelSerializer,
    MatchRequestCreateSerializer,
    MatchRequestOutSerializer,
    MatchRequestRespondSerializer,
    MatchSessionCloseSerializer,
    MatchSessionContactSerializer,
    MatchSessionCreateSerializer,
    MatchSessionOutSerializer,
    MatchSessionUpdateSerializer,
)


def _serialize_session(session, request):
    return MatchSessionOutSerializer(session, context={"request": request}).data


def _participants(match_request: MatchRequest):
    return match_request.requester.id, match_request.target.id


def _ensure_participant(user_id: int, match_request: MatchRequest, action: str):
    requester_id, target_id = _participants(match_request)
    if user_id not in (requester_id, target_id):
        return Response(
            {"detail": f"Only participants can {action}"},
            status=status.HTTP_403_FORBIDDEN,
        )
    return None


def _get_or_create_weights(user):
    weights, _ = UserPreferenceWeights.objects.get_or_create(
        user=user,
        defaults={
            "w_traits": 1.0,
            "w_institution": 1.0,
            "w_department": 1.0,
            "w_year": 1.0,
        },
    )
    return weights


@api_view(["POST"])
def create_match_request(request):
    serializer = MatchRequestCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    target_user_id = serializer.validated_data["target_user_id"]
    course = serializer.validated_data.get("course")
    topic = serializer.validated_data.get("topic")

    if target_user_id == request.user.id:
        return Response(
            {"detail": "Cannot create a match request to yourself"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        target_user = User.objects.get(id=target_user_id)
    except User.DoesNotExist:
        return Response({"detail": "Target user not found"}, status=status.HTTP_404_NOT_FOUND)

    existing = MatchRequest.objects.select_related("requester", "target").filter(
        requester=request.user,
        target=target_user,
    ).first()

    if existing:
        if existing.status == "pending":
            existing.course = course
            existing.topic = topic
            existing.save(update_fields=["course", "topic"])
            return Response(MatchRequestOutSerializer(existing).data)

        return Response(
            {"detail": f"Already exists with status '{existing.status}'"},
            status=status.HTTP_409_CONFLICT,
        )

    try:
        obj = MatchRequest.objects.create(
            requester=request.user,
            target=target_user,
            course=course,
            topic=topic,
            status="pending",
        )
    except IntegrityError:
        obj = MatchRequest.objects.select_related("requester", "target").get(
            requester=request.user, target=target_user
        )
        return Response(
            MatchRequestOutSerializer(obj).data,
            status=status.HTTP_409_CONFLICT,
        )
    obj = MatchRequest.objects.select_related("requester", "target").get(id=obj.id)
    return Response(MatchRequestOutSerializer(obj).data)


@api_view(["GET"])
def list_sent_me(request):
    qs = MatchRequest.objects.select_related("requester", "target").filter(
        requester=request.user
    ).order_by("-id")

    status_value = request.query_params.get("status")
    if status_value is not None:
        qs = qs.filter(status=status_value)

    return Response(MatchRequestOutSerializer(qs, many=True).data)


@api_view(["GET"])
def list_received_me(request):
    qs = MatchRequest.objects.select_related("requester", "target").filter(
        target=request.user
    ).order_by("-id")

    status_value = request.query_params.get("status")
    if status_value is not None:
        qs = qs.filter(status=status_value)

    return Response(MatchRequestOutSerializer(qs, many=True).data)


@api_view(["PATCH"])
def cancel_request(request, request_id):
    serializer = MatchRequestCancelSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    try:
        obj = MatchRequest.objects.select_related("requester", "target").get(id=request_id)
    except MatchRequest.DoesNotExist:
        return Response({"detail": "Match request not found"}, status=status.HTTP_404_NOT_FOUND)

    if request.user.id != obj.requester.id:
        return Response({"detail": "Only requester can cancel"}, status=status.HTTP_403_FORBIDDEN)

    if obj.status != "pending":
        return Response(
            {"detail": f"Cannot cancel when status is '{obj.status}'"},
            status=status.HTTP_409_CONFLICT,
        )

    obj.status = "canceled"
    obj.save(update_fields=["status"])
    return Response(MatchRequestOutSerializer(obj).data)


@api_view(["PATCH"])
def respond_request(request, request_id):
    serializer = MatchRequestRespondSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    try:
        obj = MatchRequest.objects.select_related("requester", "target").get(id=request_id)
    except MatchRequest.DoesNotExist:
        return Response({"detail": "Match request not found"}, status=status.HTTP_404_NOT_FOUND)

    if request.user.id != obj.target.id:
        return Response({"detail": "Only target can respond"}, status=status.HTTP_403_FORBIDDEN)

    if obj.status != "pending":
        return Response(
            {"detail": f"Cannot respond when status is '{obj.status}'"},
            status=status.HTTP_409_CONFLICT,
        )

    with transaction.atomic():
        obj.status = "accepted" if serializer.validated_data["action"] == "accept" else "declined"
        obj.save(update_fields=["status"])

        if obj.status == "accepted":
            MatchSession.objects.get_or_create(match_request=obj, defaults={"status": "open"})

    obj = MatchRequest.objects.select_related("requester", "target").get(id=request_id)
    return Response(MatchRequestOutSerializer(obj).data)


@api_view(["POST"])
def create_session(request):
    serializer = MatchSessionCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    match_request_id = serializer.validated_data["match_request_id"]

    try:
        mr = MatchRequest.objects.select_related("requester", "target").get(id=match_request_id)
    except MatchRequest.DoesNotExist:
        return Response({"detail": "MatchRequest not found"}, status=status.HTTP_404_NOT_FOUND)

    forbidden = _ensure_participant(request.user.id, mr, "create a session")
    if forbidden:
        return forbidden

    if mr.status != "accepted":
        return Response(
            {"detail": f"Cannot create session when request status is '{mr.status}'"},
            status=status.HTTP_409_CONFLICT,
        )

    existing = MatchSession.objects.select_related(
        "match_request",
        "match_request__requester",
        "match_request__target",
    ).filter(match_request=mr).first()

    if existing:
        return Response(_serialize_session(existing, request))

    session = MatchSession.objects.create(match_request=mr, status="open")
    session = MatchSession.objects.select_related(
        "match_request",
        "match_request__requester",
        "match_request__target",
    ).get(id=session.id)

    return Response(_serialize_session(session, request))


@api_view(["GET"])
def list_my_sessions(request):
    qs = MatchSession.objects.select_related(
        "match_request",
        "match_request__requester",
        "match_request__target",
    ).filter(
        Q(match_request__requester=request.user) | Q(match_request__target=request.user)
    ).order_by("-created_at")

    status_value = request.query_params.get("status")
    if status_value is not None:
        qs = qs.filter(status=status_value)

    return Response([_serialize_session(session, request) for session in qs])


@api_view(["GET"])
def my_sessions_summary(request):
    pending_count = MatchRequest.objects.filter(
        target=request.user,
        status="pending",
    ).count()

    return Response(
        {
            "pending_count": pending_count,
            "has_pending": pending_count > 0,
        }
    )


@api_view(["GET", "PATCH"])
def session_detail(request, session_id):
    try:
        session = MatchSession.objects.select_related(
            "match_request",
            "match_request__requester",
            "match_request__target",
        ).get(id=session_id)
    except MatchSession.DoesNotExist:
        return Response({"detail": "Session not found"}, status=status.HTTP_404_NOT_FOUND)

    if request.method == "GET":
        forbidden = _ensure_participant(request.user.id, session.match_request, "view this session")
        if forbidden:
            return forbidden
        return Response(_serialize_session(session, request))

    forbidden = _ensure_participant(request.user.id, session.match_request, "update this session")
    if forbidden:
        return forbidden

    if session.status == "closed":
        return Response({"detail": "Cannot update closed session"}, status=status.HTTP_409_CONFLICT)

    serializer = MatchSessionUpdateSerializer(data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)

    if "proposed_time" in serializer.validated_data:
        session.proposed_time = serializer.validated_data["proposed_time"]
        session.requester_confirmed = False
        session.target_confirmed = False
        session.confirmed_at = None
        if session.status == "confirmed":
            session.status = "open"

    if "proposed_place" in serializer.validated_data:
        session.proposed_place = serializer.validated_data["proposed_place"]
        session.requester_confirmed = False
        session.target_confirmed = False
        session.confirmed_at = None
        if session.status == "confirmed":
            session.status = "open"

    session.save()
    return Response(_serialize_session(session, request))


@api_view(["POST"])
def confirm_session_me(request, session_id):
    try:
        session = MatchSession.objects.select_related(
            "match_request",
            "match_request__requester",
            "match_request__target",
        ).get(id=session_id)
    except MatchSession.DoesNotExist:
        return Response({"detail": "Session not found"}, status=status.HTTP_404_NOT_FOUND)

    if session.status == "closed":
        return Response({"detail": "Session is closed"}, status=status.HTTP_409_CONFLICT)

    requester_id, target_id = _participants(session.match_request)
    if request.user.id not in (requester_id, target_id):
        return Response({"detail": "Only participants can confirm"}, status=status.HTTP_403_FORBIDDEN)

    if not session.proposed_time or not session.proposed_place:
        return Response(
            {"detail": "Cannot confirm without proposed_time and proposed_place"},
            status=status.HTTP_409_CONFLICT,
        )

    if request.user.id == requester_id:
        session.requester_confirmed = True
    else:
        session.target_confirmed = True

    if session.requester_confirmed and session.target_confirmed:
        session.status = "confirmed"
        session.confirmed_at = timezone.now()

    session.save()
    return Response(_serialize_session(session, request))


@api_view(["POST"])
def decline_proposal_me(request, session_id):
    try:
        session = MatchSession.objects.select_related(
            "match_request",
            "match_request__requester",
            "match_request__target",
        ).get(id=session_id)
    except MatchSession.DoesNotExist:
        return Response({"detail": "Session not found"}, status=status.HTTP_404_NOT_FOUND)

    if session.status == "closed":
        return Response({"detail": "Session is closed"}, status=status.HTTP_409_CONFLICT)

    forbidden = _ensure_participant(request.user.id, session.match_request, "decline this proposal")
    if forbidden:
        return forbidden

    session.proposed_time = None
    session.proposed_place = None
    session.requester_confirmed = False
    session.target_confirmed = False
    session.confirmed_at = None
    session.status = "open"
    session.save()

    return Response(_serialize_session(session, request))


@api_view(["POST"])
def close_session_me(request, session_id):
    try:
        session = MatchSession.objects.select_related(
            "match_request",
            "match_request__requester",
            "match_request__target",
        ).get(id=session_id)
    except MatchSession.DoesNotExist:
        return Response({"detail": "Session not found"}, status=status.HTTP_404_NOT_FOUND)

    forbidden = _ensure_participant(request.user.id, session.match_request, "close this session")
    if forbidden:
        return forbidden

    serializer = MatchSessionCloseSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    if session.status == "closed":
        return Response(_serialize_session(session, request))

    session.status = "closed"
    session.closed_at = timezone.now()
    session.close_reason = serializer.validated_data.get("close_reason") or ""
    session.save()

    return Response(_serialize_session(session, request))


@api_view(["GET"])
def get_session_contact(request, session_id):
    try:
        session = MatchSession.objects.select_related(
            "match_request",
            "match_request__requester",
            "match_request__target",
        ).get(id=session_id)
    except MatchSession.DoesNotExist:
        return Response({"detail": "Session not found"}, status=status.HTTP_404_NOT_FOUND)

    if session.status not in ("open", "confirmed"):
        return Response(
            {"detail": "Contact is available only for open/confirmed sessions"},
            status=status.HTTP_409_CONFLICT,
        )

    requester_id, target_id = _participants(session.match_request)
    if request.user.id not in (requester_id, target_id):
        return Response({"detail": "Only participants can view contact"}, status=status.HTTP_403_FORBIDDEN)

    other_user_id = target_id if request.user.id == requester_id else requester_id

    try:
        other_profile = StudentProfile.objects.get(user_id=other_user_id)
    except StudentProfile.DoesNotExist:
        return Response({"detail": "Other user did not share a phone number"}, status=status.HTTP_404_NOT_FOUND)

    if not other_profile.phone_number:
        return Response({"detail": "Other user did not share a phone number"}, status=status.HTTP_404_NOT_FOUND)

    phone = "".join(ch for ch in other_profile.phone_number if ch.isdigit())
    if len(phone) < 10:
        return Response({"detail": "Invalid phone number stored"}, status=status.HTTP_400_BAD_REQUEST)

    data = {
        "other_user_id": other_user_id,
        "other_phone_number": phone,
    }
    return Response(MatchSessionContactSerializer(data).data)
