from rest_framework import serializers

from .models import MatchRequest, MatchSession


class MatchRequestCreateSerializer(serializers.Serializer):
    target_user_id = serializers.IntegerField()
    course = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    topic = serializers.CharField(required=False, allow_blank=True, allow_null=True)


class MatchRequestRespondSerializer(serializers.Serializer):
    action = serializers.ChoiceField(choices=["accept", "decline"])


class MatchRequestCancelSerializer(serializers.Serializer):
    pass


class MatchRequestOutSerializer(serializers.ModelSerializer):
    requester_user_id = serializers.IntegerField(source="requester.id", read_only=True)
    target_user_id = serializers.IntegerField(source="target.id", read_only=True)
    requester_name = serializers.SerializerMethodField()
    target_name = serializers.SerializerMethodField()

    class Meta:
        model = MatchRequest
        fields = [
            "id",
            "requester_user_id",
            "target_user_id",
            "status",
            "course",
            "topic",
            "requester_name",
            "target_name",
        ]

    def get_requester_name(self, obj):
        return obj.requester.first_name or obj.requester.username

    def get_target_name(self, obj):
        return obj.target.first_name or obj.target.username


class MatchSessionCreateSerializer(serializers.Serializer):
    match_request_id = serializers.IntegerField()


class MatchSessionOutSerializer(serializers.ModelSerializer):
    match_request_id = serializers.IntegerField(source="match_request.id", read_only=True)
    other_user_name = serializers.SerializerMethodField()
    proposed_place = serializers.SerializerMethodField()

    class Meta:
        model = MatchSession
        fields = [
            "id",
            "match_request_id",
            "status",
            "proposed_time",
            "proposed_place",
            "requester_confirmed",
            "target_confirmed",
            "confirmed_at",
            "other_user_name",
            "closed_at",
            "close_reason",
        ]

    def get_other_user_name(self, obj):
        request = self.context.get("request")
        if not request or not getattr(request, "user", None) or not request.user.is_authenticated:
            return None

        mr = obj.match_request
        if mr.requester_id == request.user.id:
            return mr.target.first_name or mr.target.username
        return mr.requester.first_name or mr.requester.username

    def get_proposed_place(self, obj):
        return obj.proposed_place if obj.proposed_place not in ("", None) else None


class MatchSessionUpdateSerializer(serializers.Serializer):
    proposed_time = serializers.DateTimeField(required=False, allow_null=True)
    proposed_place = serializers.CharField(required=False, allow_blank=True, allow_null=True)


class MatchSessionCloseSerializer(serializers.Serializer):
    close_reason = serializers.CharField(required=False, allow_blank=True, allow_null=True)


class MatchSessionContactSerializer(serializers.Serializer):
    other_user_id = serializers.IntegerField()
    other_phone_number = serializers.CharField()
