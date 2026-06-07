from django.urls import path

from .views import my_sessions_summary

urlpatterns = [
    path("my-sessions/summary/", my_sessions_summary, name="my_sessions_summary"),
]
