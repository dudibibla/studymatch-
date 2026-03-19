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

    class Meta:
        model = User
        fields = ["id", "email", "full_name"]

    def get_full_name(self, obj):
        return obj.first_name