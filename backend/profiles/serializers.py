from rest_framework import serializers

from .models import AvatarImage, StudentProfile


class StudentProfileSerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(source="user.id", read_only=True)
    user = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()
    avatar_illustrated_url = serializers.SerializerMethodField()
    has_avatar = serializers.SerializerMethodField()
    crop_x = serializers.SerializerMethodField()
    crop_y = serializers.SerializerMethodField()
    crop_w = serializers.SerializerMethodField()
    crop_h = serializers.SerializerMethodField()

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
            "has_avatar",
            "crop_x",
            "crop_y",
            "crop_w",
            "crop_h",
        ]

    def get_user(self, obj):
        return {
            "id": obj.user.id,
            "full_name": obj.user.first_name or obj.user.username,
            "email": obj.user.email,
        }

    def _get_avatar(self, obj) -> AvatarImage | None:
        try:
            return obj.avatar_image
        except AvatarImage.DoesNotExist:
            return None

    def _avatar_base_url(self, obj) -> str | None:
        request = self.context.get("request")
        if request is None:
            return None
        return request.build_absolute_uri(f"/profiles/avatar/{obj.id}")

    def get_has_avatar(self, obj):
        return self._get_avatar(obj) is not None

    def get_avatar_url(self, obj):
        ai = self._get_avatar(obj)
        if not ai:
            return None
        base = self._avatar_base_url(obj)
        ts = int(ai.updated_at.timestamp())
        return f"{base}/display?v={ts}"

    def get_avatar_illustrated_url(self, obj):
        ai = self._get_avatar(obj)
        if not ai or not ai.illustrated:
            return None
        base = self._avatar_base_url(obj)
        ts = int(ai.updated_at.timestamp())
        return f"{base}/illustrated?v={ts}"

    def get_crop_x(self, obj):
        ai = self._get_avatar(obj)
        return ai.crop_x if ai else 0.0

    def get_crop_y(self, obj):
        ai = self._get_avatar(obj)
        return ai.crop_y if ai else 0.0

    def get_crop_w(self, obj):
        ai = self._get_avatar(obj)
        return ai.crop_w if ai else 1.0

    def get_crop_h(self, obj):
        ai = self._get_avatar(obj)
        return ai.crop_h if ai else 1.0


class StudentAnswersSubmitSerializer(serializers.Serializer):
    answers = serializers.DictField(
        child=serializers.IntegerField(min_value=1, max_value=4)
    )
