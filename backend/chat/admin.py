from django.contrib import admin
from .models import ChatMessage, PrivateMessage


@admin.register(ChatMessage)
class ChatMessageAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "created_at")
    search_fields = ("content", "user__email")
    list_filter = ("created_at",)


@admin.register(PrivateMessage)
class PrivateMessageAdmin(admin.ModelAdmin):
    list_display = ("id", "sender", "receiver", "is_read", "created_at")
    search_fields = ("content", "sender__email", "receiver__email")
    list_filter = ("is_read", "created_at")
