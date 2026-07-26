# tracker/views.py
#
# A "view" is the code that runs when the frontend calls one of our
# API addresses. Each view below is grouped under a comment banner
# that names the exact frontend page/file it powers, so the junior
# developer can find "which Python code answers this button" quickly.

from datetime import date

from django.http import JsonResponse
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import (
    User, Institution, InstitutionListItem, Instructor, Student,
    Session, Subtopic, Progress, ChatMessage, Resource,
)
from .serializers import (
    RegisterSerializer, MeSerializer, InstitutionSerializer, InstructorSerializer,
    StudentSerializer, InstitutionListItemSerializer, SessionSerializer,
    ProgressSerializer, ChatMessageSerializer, ResourceSerializer,
)
from .permissions import IsGeneralAdmin, IsInstitution, IsInstructor, IsStudent


def health_check(request):
    """
    GET /api/health/
    Answers two questions at once, with zero authentication required:
      1. Is the backend reachable at all?
      2. Is the database actually migrated and working?
    Open this URL directly in a browser any time you're not sure
    whether "the backend" or "the database" is the problem - if this
    page loads and shows database_ok: true, both are fine, and any
    remaining problem is in the frontend/browser (see docs/USER_GUIDE.md).
    """
    try:
        # A real query against the database - if migrations were never
        # run (or db.sqlite3 is missing/corrupted), this line raises an
        # exception instead of silently returning zero.
        user_counts = {
            "institutions": User.objects.filter(role="INSTITUTION").count(),
            "instructors": User.objects.filter(role="INSTRUCTOR").count(),
            "students": User.objects.filter(role="STUDENT").count(),
        }
        return JsonResponse({
            "status": "ok",
            "database_ok": True,
            "registered_accounts": user_counts,
        })
    except Exception as exc:
        return JsonResponse({
            "status": "error",
            "database_ok": False,
            "error": str(exc),
            "fix": "Run 'python manage.py migrate' inside the backend/ folder, then try this page again.",
        }, status=500)


# ===========================================================================
# AUTH  (login.html, sign-up.html)
# ===========================================================================

class RegisterView(generics.CreateAPIView):
    """
    POST /api/auth/register/
    Body: { name, email, password, role, ...role-specific fields }
    Powers the single sign-up.html form (all 3 role tabs post here).
    Not logged in yet at this point, so AllowAny.
    """
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = serializer.save()
        return Response(
            {"message": "Account created successfully.", "role": result["user"].role},
            status=status.HTTP_201_CREATED,
        )


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    SimpleJWT's default login only returns {"access", "refresh"}.
    login.html needs to know the user's ROLE and NAME right away (to
    pick the right dashboard and greet the user), so we add those two
    extra fields onto the same response - this saves the frontend from
    making a SECOND request just to find out who logged in.
    """

    def validate(self, attrs):
        data = super().validate(attrs)
        data["role"] = self.user.role
        data["name"] = self.user.name
        data["email"] = self.user.email
        return data


class LoginView(TokenObtainPairView):
    """POST /api/auth/login/  Body: { email, password } -> tokens + role + name."""
    serializer_class = CustomTokenObtainPairSerializer


class MeView(APIView):
    """
    GET   /api/auth/me/   - "who is currently logged in?"
    PATCH /api/auth/me/   - update my own name/email (instructor-settings.html "Save Profile")
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(MeSerializer(request.user).data)

    def patch(self, request):
        serializer = MeSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class ChangePasswordView(APIView):
    """
    POST /api/auth/change-password/
    Body: { current_password, new_password }
    Powers instructor-settings.html's "Update Password" button.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        current_password = request.data.get("current_password", "")
        new_password = request.data.get("new_password", "")

        if not request.user.check_password(current_password):
            return Response({"current_password": "Current password is incorrect."}, status=400)

        from django.contrib.auth.password_validation import validate_password
        try:
            validate_password(new_password, user=request.user)
        except Exception as exc:
            return Response({"new_password": list(exc.messages)}, status=400)

        request.user.set_password(new_password)
        request.user.save()
        return Response({"message": "Password updated successfully."})


# ===========================================================================
# INSTITUTION DASHBOARD  (institution.js)
# ===========================================================================

class InstitutionListItemViewSet(viewsets.ModelViewSet):
    """
    /api/institution/list-items/            (departments, courses, levels, types)
    /api/institution/list-items/<id>/
    Powers institutionApp.renderDepartments/renderCourses/renderLevels/renderTypes
    and their matching add.../remove... functions in institution.js.
    A query string ?category=DEPARTMENT filters to just one chip list.
    """
    serializer_class = InstitutionListItemSerializer
    permission_classes = [IsInstitution]

    def get_queryset(self):
        qs = InstitutionListItem.objects.filter(institution__user=self.request.user)
        category = self.request.query_params.get("category")
        if category:
            qs = qs.filter(category=category.upper())
        return qs

    def perform_create(self, serializer):
        institution = self.request.user.institution_profile
        serializer.save(institution=institution)


class InstitutionDirectoryView(APIView):
    """
    GET /api/institution/directory/
    Powers institutionApp.renderDirectories() - the "Student Directory"
    and "Instructor Directory" roster cards.
    """
    permission_classes = [IsInstitution]

    def get(self, request):
        institution = request.user.institution_profile
        students = Student.objects.filter(institution=institution)
        instructors = Instructor.objects.filter(institution=institution)
        return Response({
            "students": StudentSerializer(students, many=True).data,
            "instructors": InstructorSerializer(instructors, many=True).data,
        })


class InstitutionStatsView(APIView):
    """
    GET /api/institution/stats/
    Powers institutionApp.updateStats() (totalSessions, activeToday) and
    the counters shown next to each directory list.
    """
    permission_classes = [IsInstitution]

    def get(self, request):
        institution = request.user.institution_profile
        total_students = Student.objects.filter(institution=institution).count()
        total_instructors = Instructor.objects.filter(institution=institution).count()
        total_departments = InstitutionListItem.objects.filter(
            institution=institution, category="DEPARTMENT"
        ).count()
        total_sessions = Session.objects.filter(instructor__institution=institution).count()
        active_today = Progress.objects.filter(
            student__institution=institution, subtopic__session__date=date.today()
        ).values("student").distinct().count()

        return Response({
            "total_students": total_students,
            "total_instructors": total_instructors,
            "total_departments": total_departments,
            "total_sessions": total_sessions,
            "active_today": active_today,
        })


# ===========================================================================
# GENERAL ADMIN  (oversees every institution)
# ===========================================================================

class InstitutionAdminViewSet(viewsets.ReadOnlyModelViewSet):
    """
    /api/admin/institutions/                 - list every institution
    /api/admin/institutions/<id>/verify/      - approve one (custom action below)
    Only the platform-wide General Admin account can reach this.
    """
    queryset = Institution.objects.all()
    serializer_class = InstitutionSerializer
    permission_classes = [IsGeneralAdmin]

    @action(detail=True, methods=["post"])
    def verify(self, request, pk=None):
        institution = self.get_object()
        institution.is_verified = True
        institution.save()
        return Response(InstitutionSerializer(institution).data)


# ===========================================================================
# INSTRUCTOR DASHBOARD  (instructor.js, instructor-session.html,
# instructor-student.html, instructor-chat.html, instructor-analysis.html,
# resources-library.html)
# ===========================================================================

class InstructorSessionViewSet(viewsets.ModelViewSet):
    """
    /api/instructor/sessions/          (list past sessions, publish a new one)
    /api/instructor/sessions/<id>/
    Powers instructorApp.publishSession()/renderPastSessions() and, on the
    student side, the read-only list every student sees.
    """
    serializer_class = SessionSerializer
    permission_classes = [IsInstructor]

    def get_queryset(self):
        return Session.objects.filter(instructor__user=self.request.user)

    def perform_create(self, serializer):
        instructor = self.request.user.instructor_profile
        serializer.save(instructor=instructor, is_published=True)


class InstructorStudentRosterView(APIView):
    """GET /api/instructor/students/  - powers instructorApp.renderStudents()."""
    permission_classes = [IsInstructor]

    def get(self, request):
        instructor = request.user.instructor_profile
        students = Student.objects.filter(instructor=instructor)
        return Response(StudentSerializer(students, many=True).data)


class InstructorStatsView(APIView):
    """GET /api/instructor/stats/ - powers the 3 stat-cards on instructor-dashboard.html."""
    permission_classes = [IsInstructor]

    def get(self, request):
        instructor = request.user.instructor_profile
        total_students = Student.objects.filter(instructor=instructor).count()
        sessions = Session.objects.filter(instructor=instructor)
        total_sessions = sessions.count()

        # "Average engagement" = what share of (student x subtopic) pairs
        # actually received a self-rating. Mirrors the maths that used to
        # live inside instructorApp.updateStats() in instructor.js.
        total_possible = 0
        total_rated = 0
        for session in sessions:
            subtopic_count = session.subtopics.count()
            total_possible += subtopic_count * total_students
            total_rated += Progress.objects.filter(subtopic__session=session).count()
        avg_engagement = round((total_rated / total_possible) * 100) if total_possible else 0

        return Response({
            "total_students": total_students,
            "total_sessions": total_sessions,
            "avg_engagement": avg_engagement,
        })


class InstructorAnalyticsView(APIView):
    """
    GET /api/instructor/analytics/
    Powers instructor-analysis.html's "Topic Performance" bars - the
    percentage of students who rated each subtopic "High Assurance".
    """
    permission_classes = [IsInstructor]

    def get(self, request):
        instructor = request.user.instructor_profile
        subtopics = Subtopic.objects.filter(session__instructor=instructor)

        breakdown = []
        all_percentages = []
        for subtopic in subtopics:
            ratings = Progress.objects.filter(subtopic=subtopic)
            total = ratings.count()
            if total == 0:
                continue
            high = ratings.filter(rating="HIGH").count()
            percentage = round((high / total) * 100)
            breakdown.append({"topic": subtopic.name, "mastered_percentage": percentage})
            all_percentages.append(percentage)

        class_average = round(sum(all_percentages) / len(all_percentages)) if all_percentages else 0

        return Response({
            "class_average": class_average,
            "active_students": Student.objects.filter(instructor=instructor).count(),
            "topic_breakdown": breakdown,
        })


class ChatMessageViewSet(viewsets.ModelViewSet):
    """
    /api/chat/messages/
    Powers instructor-chat.html. One chat room per instructor; both the
    instructor and their own students may read and post in it.
    """
    serializer_class = ChatMessageSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == "INSTRUCTOR":
            instructor = user.instructor_profile
        elif user.role == "STUDENT":
            instructor = user.student_profile.instructor
        else:
            return ChatMessage.objects.none()
        return ChatMessage.objects.filter(instructor=instructor)

    def perform_create(self, serializer):
        user = self.request.user
        instructor = user.instructor_profile if user.role == "INSTRUCTOR" else user.student_profile.instructor
        serializer.save(sender=user, instructor=instructor)


class ResourceViewSet(viewsets.ModelViewSet):
    """
    /api/resources/
    Powers resources-library.html. Instructors upload/manage resources;
    their students may only view them.
    """
    serializer_class = ResourceSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == "INSTRUCTOR":
            return Resource.objects.filter(instructor__user=user)
        if user.role == "STUDENT":
            return Resource.objects.filter(instructor=user.student_profile.instructor)
        return Resource.objects.none()

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [permissions.IsAuthenticated()]
        return [IsInstructor()]

    def perform_create(self, serializer):
        serializer.save(instructor=self.request.user.instructor_profile)


# ===========================================================================
# STUDENT DASHBOARD  (student.js)
# ===========================================================================

class StudentSessionListView(APIView):
    """
    GET /api/student/sessions/
    Powers studentApp.renderSessions() - every PUBLISHED session that
    belongs to the student's own instructor, newest first.
    """
    permission_classes = [IsStudent]

    def get(self, request):
        instructor = request.user.student_profile.instructor
        sessions = Session.objects.filter(instructor=instructor, is_published=True)
        return Response(SessionSerializer(sessions, many=True).data)


class ProgressViewSet(viewsets.ModelViewSet):
    """
    /api/student/progress/
    Powers studentApp.saveProgress(). A student sends {subtopic, rating}
    and we either create a new row or update their existing rating for
    that subtopic (this "create OR update" behaviour is called an
    "upsert" - see perform_create below).
    """
    serializer_class = ProgressSerializer
    permission_classes = [IsStudent]

    def get_queryset(self):
        return Progress.objects.filter(student__user=self.request.user)

    def perform_create(self, serializer):
        student = self.request.user.student_profile
        subtopic = serializer.validated_data["subtopic"]
        # update_or_create either updates the ONE existing row for this
        # (student, subtopic) pair, or makes a new one if none exists yet.
        Progress.objects.update_or_create(
            student=student,
            subtopic=subtopic,
            defaults={"rating": serializer.validated_data["rating"]},
        )


class StudentStatsView(APIView):
    """GET /api/student/stats/ - powers the stat-cards on the student dashboard."""
    permission_classes = [IsStudent]

    def get(self, request):
        student = request.user.student_profile
        ratings = Progress.objects.filter(student=student)

        # Same 100/60/30 scoring scale the old frontend used in
        # studentApp.updateStats(), just calculated on the server now.
        score_map = {"HIGH": 100, "MODERATE": 60, "WEAK": 30}
        total_score = sum(score_map[r.rating] for r in ratings)
        count = ratings.count()

        return Response({
            "total_sessions": Session.objects.filter(
                instructor=student.instructor, is_published=True
            ).count(),
            "average_score": round(total_score / count) if count else 0,
            "strength_count": ratings.filter(rating="HIGH").count(),
            "weakness_count": ratings.filter(rating="WEAK").count(),
        })


class StudentHistoryView(APIView):
    """
    GET /api/student/history/
    Powers studentApp.renderHistory() - one row per session showing how
    many of that session's topics the student marked "High Assurance".
    """
    permission_classes = [IsStudent]

    def get(self, request):
        student = request.user.student_profile
        sessions = Session.objects.filter(instructor=student.instructor, is_published=True)

        history = []
        for session in sessions:
            subtopic_ids = list(session.subtopics.values_list("id", flat=True))
            student_ratings = Progress.objects.filter(student=student, subtopic_id__in=subtopic_ids)
            mastered = student_ratings.filter(rating="HIGH").count()
            history.append({
                "date": session.date,
                "topics": [s.name for s in session.subtopics.all()],
                "mastered": mastered,
                "total": len(subtopic_ids),
            })
        return Response(history)
