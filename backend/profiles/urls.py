from django.urls import path

from .views import (
    avatar_view,
    dismiss_suggestion,
    get_suggestions,
    me_profile,
    recrop_avatar,
    serve_avatar,
    submit_answers,
)

urlpatterns = [
    path("me", me_profile),
    path("me/avatar", avatar_view),
    path("me/avatar/recrop", recrop_avatar),
    path("me/answers", submit_answers),
    path("me/suggestions", get_suggestions),
    path("me/suggestions/<int:user_id>/dismiss", dismiss_suggestion),
    path("avatar/<int:profile_id>/<str:variant>", serve_avatar),
]
