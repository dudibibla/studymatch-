from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import ChatMessage
from .serializers import ChatMessageOutSerializer, ChatMessageCreateSerializer


@api_view(["GET"])
@permission_classes([AllowAny])
def list_messages(request):
    after_id = request.query_params.get("after_id")
    limit = int(request.query_params.get("limit") or 30)
    limit = max(1, min(limit, 100))

    qs = ChatMessage.objects.select_related("user", "reply_to").all()

    if after_id:
        try:
            qs = qs.filter(id__gt=int(after_id))
        except ValueError:
            return Response({"detail": "after_id must be int"}, status=status.HTTP_400_BAD_REQUEST)

    qs = qs.order_by("id")[:limit]
    return Response(ChatMessageOutSerializer(qs, many=True).data)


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

    return Response(ChatMessageOutSerializer(msg).data, status=status.HTTP_201_CREATED)