from django.urls import path
from .views import list_messages, create_message

urlpatterns = [
    path("messages", list_messages, name="chat_messages_list"),
    path("messages/create", create_message, name="chat_messages_create"),
]