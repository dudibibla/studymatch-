from django.contrib.auth.models import User
from rest_framework import serializers


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    full_name = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ["id", "email", "password", "full_name"]

    def create(self, validated_data):
        password = validated_data.pop("password")
        full_name = validated_data.pop("full_name")

        user = User(
            username=validated_data["email"],
            email=validated_data["email"],
            first_name=full_name,
        )

        user.set_password(password)
        user.save()

        return user


class MeSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()
    avatar_illustrated_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "email", "full_name", "avatar_url", "avatar_illustrated_url"]

    def get_full_name(self, obj):
        return obj.first_name

    def _build_url(self, file_field):
        if not file_field:
            return None
        request = self.context.get("request")
        if request:
            return request.build_absolute_uri(file_field.url)
        return file_field.url

    def get_avatar_url(self, obj):
        try:
            return self._build_url(obj.student_profile.avatar)
        except Exception:
            return None

    def get_avatar_illustrated_url(self, obj):
        try:
            return self._build_url(obj.student_profile.avatar_illustrated)
        except Exception:
            return None