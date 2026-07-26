# tracker/urls.py
#
# This is the map of every web address ("endpoint") the frontend can
# call. Endpoints are grouped in the same order as views.py so the two
# files are easy to read side by side.

from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    RegisterView, LoginView, MeView, ChangePasswordView, health_check,
    InstitutionListItemViewSet, InstitutionDirectoryView, InstitutionStatsView,
    InstitutionAdminViewSet,
    InstructorSessionViewSet, InstructorStudentRosterView, InstructorStatsView,
    InstructorAnalyticsView, ChatMessageViewSet, ResourceViewSet,
    StudentSessionListView, ProgressViewSet, StudentStatsView, StudentHistoryView,
)

# A DefaultRouter auto-builds the list/create/retrieve/update/delete URLs
# for anything that is a ViewSet, so we don't have to type each one by hand.
router = DefaultRouter()
router.register("institution/list-items", InstitutionListItemViewSet, basename="institution-list-item")
router.register("admin/institutions", InstitutionAdminViewSet, basename="admin-institution")
router.register("instructor/sessions", InstructorSessionViewSet, basename="instructor-session")
router.register("chat/messages", ChatMessageViewSet, basename="chat-message")
router.register("resources", ResourceViewSet, basename="resource")
router.register("student/progress", ProgressViewSet, basename="student-progress")

urlpatterns = [
    # ---- HEALTH CHECK ------------------------------------------------------
    path("health/", health_check, name="health"),

    # ---- AUTH (login.html, sign-up.html) --------------------------------
    path("auth/register/", RegisterView.as_view(), name="register"),
    path("auth/login/", LoginView.as_view(), name="login"),
    path("auth/login/refresh/", TokenRefreshView.as_view(), name="login-refresh"),
    path("auth/me/", MeView.as_view(), name="me"),
    path("auth/change-password/", ChangePasswordView.as_view(), name="change-password"),

    # ---- INSTITUTION DASHBOARD (institution.js) --------------------------
    path("institution/directory/", InstitutionDirectoryView.as_view(), name="institution-directory"),
    path("institution/stats/", InstitutionStatsView.as_view(), name="institution-stats"),

    # ---- INSTRUCTOR DASHBOARD (instructor.js + its sibling html pages) --
    path("instructor/students/", InstructorStudentRosterView.as_view(), name="instructor-students"),
    path("instructor/stats/", InstructorStatsView.as_view(), name="instructor-stats"),
    path("instructor/analytics/", InstructorAnalyticsView.as_view(), name="instructor-analytics"),

    # ---- STUDENT DASHBOARD (student.js) ----------------------------------
    path("student/sessions/", StudentSessionListView.as_view(), name="student-sessions"),
    path("student/stats/", StudentStatsView.as_view(), name="student-stats"),
    path("student/history/", StudentHistoryView.as_view(), name="student-history"),

    # ---- everything registered on the router above -----------------------
    path("", include(router.urls)),
]
