from rest_framework import serializers

from .models import StudentProfile


class StudentProfileSerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(source="user.id", read_only=True)
    user = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()
    avatar_illustrated_url = serializers.SerializerMethodField()

    class Meta:
        model = StudentProfile
        fields = [
            "id",
            "user_id",
            "institution",
            "city",
            "degree_type",
            "department",
            "year_of_study",
            "phone_number",
            "gender",
            "cognitive_style",
            "communication_style",
            "social_style",
            "motivation_style",
            "user",
            "avatar_url",
            "avatar_illustrated_url",
        ]

    def get_user(self, obj):
        return {
            "id": obj.user.id,
            "full_name": obj.user.first_name or obj.user.username,
            "email": obj.user.email,
        }

    def _abs_url(self, field_file):
        if not field_file:
            return None
        request = self.context.get("request")
        if request:
            return request.build_absolute_uri(field_file.url)
        return field_file.url

    def get_avatar_url(self, obj):
        return self._abs_url(obj.avatar)

    def get_avatar_illustrated_url(self, obj):
        return self._abs_url(obj.avatar_illustrated)


class StudentAnswersSubmitSerializer(serializers.Serializer):
    answers = serializers.DictField(
        child=serializers.IntegerField(min_value=1, max_value=4)
    )
