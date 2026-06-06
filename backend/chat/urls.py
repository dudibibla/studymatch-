from django.urls import path
from .views import (
    list_messages,
    create_message,
    list_private_conversation_users,
    get_private_conversation,
    create_private_message,
)

urlpatterns = [
    path("messages", list_messages, name="chat_messages_list"),
    path("messages/create", create_message, name="chat_messages_create"),
    path("private/conversations", list_private_conversation_users, name="private_conversations_list"),
    path("private/conversations/", list_private_conversation_users, name="private_conversations_list_slash"),
    path("private/<int:user_id>", get_private_conversation, name="private_conversation_detail"),
    path("private/<int:user_id>/", get_private_conversation, name="private_conversation_detail_slash"),
    path("private/<int:user_id>/send", create_private_message, name="private_message_create"),
    path("private/<int:user_id>/send/", create_private_message, name="private_message_create_slash"),
]
