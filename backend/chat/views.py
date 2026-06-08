from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from django.contrib.auth.models import User
from django.db.models import Q

from .models import ChatMessage, PrivateMessage
from matching.models import MatchRequest
from .serializers import (
    ChatMessageOutSerializer,
    ChatMessageCreateSerializer,
    PrivateMessageOutSerializer,
    PrivateMessageCreateSerializer,
)


@api_view(["GET"])
@permission_classes([AllowAny])
def list_messages(request):
    after_id = request.query_params.get("after_id")
    limit = int(request.query_params.get("limit") or 30)
    limit = max(1, min(limit, 100))

    qs = ChatMessage.objects.select_related("user", "user__student_profile", "reply_to", "reply_to__user", "reply_to__user__student_profile").all()

    if after_id:
        try:
            qs = qs.filter(id__gt=int(after_id))
        except ValueError:
            return Response({"detail": "after_id must be int"}, status=status.HTTP_400_BAD_REQUEST)

    qs = qs.order_by("id")[:limit]
    return Response(ChatMessageOutSerializer(qs, many=True, context={"request": request}).data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_message(request):
    serializer = ChatMessageCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    reply_to = None
    reply_to_id = serializer.validated_data.get("reply_to_id")

    if reply_to_id is not None:
        reply_to = ChatMessage.objects.filter(id=reply_to_id).first()
        if not reply_to:
            return Response({"detail": "reply_to_id not found"}, status=status.HTTP_400_BAD_REQUEST)

    msg = ChatMessage.objects.create(
        user=request.user,
        content=serializer.validated_data["content"].strip(),
        reply_to=reply_to,
    )

    return Response(ChatMessageOutSerializer(msg, context={"request": request}).data, status=status.HTTP_201_CREATED)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def list_private_conversation_users(request):
    summaries_by_user_id = {}

    accepted_matches = (
        MatchRequest.objects
        .filter(status="accepted")
        .filter(Q(requester=request.user) | Q(target=request.user))
        .select_related("requester", "target")
        .order_by("-id")
    )

    for match in accepted_matches:
        other_user = match.target if match.requester_id == request.user.id else match.requester
        if other_user.id in summaries_by_user_id:
            continue

        summaries_by_user_id[other_user.id] = {
            "user": {
                "id": other_user.id,
                "email": other_user.email,
                "full_name": other_user.first_name,
            },
            "last_message": None,
            "unread_count": 0,
        }

    messages = (
        PrivateMessage.objects
        .filter(Q(sender=request.user) | Q(receiver=request.user))
        .select_related("sender", "sender__studentprofile", "receiver", "receiver__studentprofile")
        .order_by("-created_at")
    )

    for message in messages:
        other_user = message.receiver if message.sender_id == request.user.id else message.sender
        if other_user.id not in summaries_by_user_id:
            summaries_by_user_id[other_user.id] = {
                "user": {
                    "id": other_user.id,
                    "email": other_user.email,
                    "full_name": other_user.first_name,
                },
                "last_message": None,
                "unread_count": 0,
            }

        if summaries_by_user_id[other_user.id]["last_message"] is None:
            summaries_by_user_id[other_user.id]["last_message"] = PrivateMessageOutSerializer(message, context={"request": request}).data

    for summary in summaries_by_user_id.values():
        summary["unread_count"] = PrivateMessage.objects.filter(
            sender_id=summary["user"]["id"],
            receiver=request.user,
            is_read=False,
        ).count()

    return Response(list(summaries_by_user_id.values()))


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_private_conversation(request, user_id):
    other_user = User.objects.filter(id=user_id).first()
    if not other_user:
        return Response({"detail": "User not found"}, status=status.HTTP_404_NOT_FOUND)
    if other_user.id == request.user.id:
        return Response({"detail": "Cannot open a private conversation with yourself"}, status=status.HTTP_400_BAD_REQUEST)

    qs = (
        PrivateMessage.objects
        .filter(
            Q(sender=request.user, receiver=other_user)
            | Q(sender=other_user, receiver=request.user)
        )
        .select_related("sender", "sender__studentprofile", "receiver", "receiver__studentprofile")
        .order_by("id")
    )

    PrivateMessage.objects.filter(
        sender=other_user,
        receiver=request.user,
        is_read=False,
    ).update(is_read=True)

    return Response(PrivateMessageOutSerializer(qs, many=True, context={"request": request}).data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_private_message(request, user_id):
    receiver = User.objects.filter(id=user_id).first()
    if not receiver:
        return Response({"detail": "User not found"}, status=status.HTTP_404_NOT_FOUND)
    if receiver.id == request.user.id:
        return Response({"detail": "Cannot send a private message to yourself"}, status=status.HTTP_400_BAD_REQUEST)

    serializer = PrivateMessageCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    message = PrivateMessage.objects.create(
        sender=request.user,
        receiver=receiver,
        content=serializer.validated_data["content"].strip(),
    )

    return Response(PrivateMessageOutSerializer(message, context={"request": request}).data, status=status.HTTP_201_CREATED)
