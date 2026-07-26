# edu_tracker/urls.py  (the ROOT url file - Django looks here FIRST)
#
# This file only does one important job for us: it says
# "any web address that starts with /api/... should be handled by
# the tracker app's own urls.py file".
#
# Keeping the root urls.py this short is intentional - all the REAL
# routing logic lives in tracker/urls.py so there is only ONE place
# to look when you need to find or add an endpoint.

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
    return JsonResponse({
        "status": "EduTrack Pro backend is running.",
        "try_this": "http://127.0.0.1:8000/api/health/",
        "browsable_api": "http://127.0.0.1:8000/api/  (requires login - see docs/USER_GUIDE.md)",
        "admin_site": "http://127.0.0.1:8000/admin/",
    })


urlpatterns = [
    # A friendly message at the bare root, e.g. http://127.0.0.1:8000/
    path("", root_status, name="root-status"),

    # Django's built-in admin dashboard, at /admin/
    # (useful for you, the developer, to view/edit data by hand)
    path("admin/", admin.site.urls),

    # Every API endpoint the frontend will call starts with /api/
    # e.g. /api/auth/login/, /api/students/, /api/courses/
    path("api/", include("tracker.urls")),
]

# In development, this lets Django serve uploaded files (like profile
# pictures) directly, e.g. http://127.0.0.1:8000/media/profile_pictures/x.jpg
# This block should NOT be used in production (see the settings PDF).
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
