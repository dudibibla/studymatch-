from django.urls import path
from .views import create_feedback, get_feedback_for_session

urlpatterns = [
    path("", create_feedback, name="create_feedback"),
    path("<int:session_id>", get_feedback_for_session, name="get_feedback_for_session"),
]