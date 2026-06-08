from django.urls import path

from .views import dismiss_suggestion, get_suggestions, me_profile, submit_answers, upload_avatar

urlpatterns = [
    path("me", me_profile),
    path("me/avatar", upload_avatar),
    path("me/answers", submit_answers),
    path("me/suggestions", get_suggestions),
    path("me/suggestions/<int:user_id>/dismiss", dismiss_suggestion),
]
