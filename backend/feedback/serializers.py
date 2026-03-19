from rest_framework import serializers
from .models import SessionFeedback


class SessionFeedbackCreateSerializer(serializers.Serializer):
    session_id = serializers.IntegerField()
    to_user_id = serializers.IntegerField()
    rating = serializers.IntegerField(min_value=1, max_value=5)
    tags = serializers.CharField(required=False, allow_blank=True)
    comment = serializers.CharField(required=False, allow_blank=True)


class SessionFeedbackOutSerializer(serializers.ModelSerializer):
    from_user_id = serializers.IntegerField(source="from_user.id")
    to_user_id = serializers.IntegerField(source="to_user.id")
    session_id = serializers.IntegerField(source="session.id")

    class Meta:
        model = SessionFeedback
        fields = [
            "id",
            "session_id",
            "from_user_id",
            "to_user_id",
            "rating",
            "tags",
            "comment",
            "created_at",
        ]