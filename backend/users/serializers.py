from django.contrib.auth.models import User
from django.core.exceptions import ObjectDoesNotExist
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

    def _avatar_variant_url(self, obj, variant):
        # Avatars live in the separate AvatarImage model (see migration 0008),
        # served as binary via /profiles/avatar/<profile_id>/<variant>.
        # Reverse OneToOne accessors raise RelatedObjectDoesNotExist (a subclass
        # of ObjectDoesNotExist), which getattr() does NOT swallow — catch it.
        try:
            profile = obj.student_profile
            ai = profile.avatar_image
        except ObjectDoesNotExist:
            return None

        if variant == "illustrated" and not ai.illustrated:
            return None

        base = f"/profiles/avatar/{profile.id}/{variant}"
        request = self.context.get("request")
        if request is not None:
            base = request.build_absolute_uri(base)

        ts = int(ai.updated_at.timestamp())
        return f"{base}?v={ts}"

    def get_avatar_url(self, obj):
        return self._avatar_variant_url(obj, "display")

    def get_avatar_illustrated_url(self, obj):
        return self._avatar_variant_url(obj, "illustrated")