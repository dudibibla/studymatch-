from django.urls import path
from .views import (
    create_session,
    list_my_sessions,
    session_detail,
    confirm_session_me,
    decline_proposal_me,
    close_session_me,
    get_session_contact,
)

urlpatterns = [
    path("", create_session, name="create_match_session"),
    path("me", list_my_sessions, name="list_my_sessions"),
    path("<int:session_id>", session_detail, name="match_session_detail"),
    path("<int:session_id>/confirm-me", confirm_session_me, name="confirm_me"),
    path("<int:session_id>/decline-proposal-me", decline_proposal_me, name="decline_proposal_me"),
    path("<int:session_id>/close-me", close_session_me, name="close_me"),
    path("<int:session_id>/contact", get_session_contact, name="session_contact"),
]