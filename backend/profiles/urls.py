from django.urls import path

from .views import get_suggestions, me_profile, submit_answers

urlpatterns = [
    path("me", me_profile),
    path("me/answers", submit_answers),
    path("me/suggestions", get_suggestions),
]
