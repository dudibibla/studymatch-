from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path, re_path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("auth/", include("users.urls")),
    path("profiles/", include("profiles.urls")),
    path("api/matching/", include("matching.urls")),
    re_path(r"^match-requests/?", include("matching.match_requests_urls")),
    re_path(r"^match-sessions/?", include("matching.match_sessions_urls")),
    re_path(r"^session-feedback/?", include("feedback.urls")),
    re_path(r"^chat/?", include("chat.urls")),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
