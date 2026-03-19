from django.urls import path
from .views import (
    create_match_request,
    list_sent_me,
    list_received_me,
    respond_request,
    cancel_request,
)

urlpatterns = [
    path("", create_match_request, name="create_match_request"),
    path("sent/me", list_sent_me, name="list_sent_requests"),
    path("received/me", list_received_me, name="list_received_requests"),
    path("<int:request_id>/respond", respond_request, name="respond_match_request"),
    path("<int:request_id>/cancel", cancel_request, name="cancel_match_request"),
]