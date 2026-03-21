from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import register_view, login_view, me_view

urlpatterns = [
    path("register", register_view),
    path("login", login_view),
    path("me", me_view),
    path("refresh", TokenRefreshView.as_view()),
]