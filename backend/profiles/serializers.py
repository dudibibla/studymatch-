from rest_framework import serializers

from .models import StudentProfile


class StudentProfileSerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(source="user.id", read_only=True)
    user = serializers.SerializerMethodField()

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
        ]

    def get_user(self, obj):
        return {
            "id": obj.user.id,
            "full_name": obj.user.first_name or obj.user.username,
            "email": obj.user.email,
        }


class StudentAnswersSubmitSerializer(serializers.Serializer):
    answers = serializers.DictField(
        child=serializers.IntegerField(min_value=1, max_value=4)
    )
