from rest_framework import serializers
from .models import ChatMessage, PrivateMessage
from users.serializers import MeSerializer


class ReplyPreviewSerializer(serializers.ModelSerializer):
    user = MeSerializer(read_only=True)

    class Meta:
        model = ChatMessage
        fields = ["id", "user", "content", "created_at"]


class ChatMessageOutSerializer(serializers.ModelSerializer):
    user = MeSerializer(read_only=True)
    reply_to = ReplyPreviewSerializer(read_only=True)

    class Meta:
        model = ChatMessage
        fields = ["id", "user", "content", "reply_to", "created_at"]


class ChatMessageCreateSerializer(serializers.Serializer):
    content = serializers.CharField(min_length=1, max_length=500)
    reply_to_id = serializers.IntegerField(required=False, allow_null=True)


class PrivateMessageOutSerializer(serializers.ModelSerializer):
    sender = MeSerializer(read_only=True)
    receiver = MeSerializer(read_only=True)

    class Meta:
        model = PrivateMessage
        fields = ["id", "sender", "receiver", "content", "created_at", "is_read"]


class PrivateMessageCreateSerializer(serializers.Serializer):
    content = serializers.CharField(min_length=1, max_length=500)
