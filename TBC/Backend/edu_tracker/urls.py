from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.http import JsonResponse


def root_status(request):
    # BUG FIX: visiting http://127.0.0.1:8000/ with nothing after the
    # slash used to show Django's raw "Page not found (404)" screen,
    # which looks exactly like a broken server even when everything is
    # actually working fine (this project simply never defined a page
    # for the bare root address). This view replaces that scary 404
    # with a small, friendly confirmation message instead.
    return JsonResponse(
        {
            "status": "EduTrack Pro backend is running.",
            "try_this": "http://127.0.0.1:8000/api/health/",
            "browsable_api": "http://127.0.0.1:8000/api/  (requires login - see docs/USER_GUIDE.md)",
            "admin_site": "http://127.0.0.1:8000/admin/",
        }
    )


urlpatterns = [
    path("", root_status, name="root-status"),
    # Django's built-in admin dashboard, at /admin/
    # this is when a developer wants to manually edit the database
    path("admin/", admin.site.urls),
    # Every API endpoint the frontend will call starts with /api/
    # e.g. /api/auth/login/, /api/students/, /api/courses/
    path("api/", include("tracker.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
