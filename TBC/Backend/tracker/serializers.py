# tracker/serializers.py
#
# A serializer's job: turn a Django model object into JSON (for
# responses) and turn incoming JSON into a validated Python object
# (for saving). Every serializer below maps directly onto one of the
# screens the junior developer already built.

from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import (
    User,
    Institution,
    InstitutionListItem,
    Instructor,
    Student,
    Session,
    Subtopic,
    Progress,
    ChatMessage,
    Resource,
)


# ---------------------------------------------------------------------------
# REGISTRATION (sign-up.html -> POST /api/auth/register/)
# ---------------------------------------------------------------------------
# sign-up.html has ONE form with 3 tabs (Student / Instructor / Institution).
# We mirror that with ONE serializer that reads a "role" field and then
# only requires the extra fields that role actually needs. This matches
# the frontend 1-to-1: there is one <form>, so there is one endpoint.
class RegisterSerializer(serializers.Serializer):
    # ---- fields every role's form has -----------------------------------
    name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, validators=[validate_password])
    role = serializers.ChoiceField(choices=["STUDENT", "INSTRUCTOR", "INSTITUTION"])

    # ---- only used when role == "INSTRUCTOR" -----------------------------
    # This is what the frontend calls the "Institution Authentication Code".
    institution_code = serializers.CharField(required=False, allow_blank=True)

    # ---- only used when role == "STUDENT" ---------------------------------
    # This is what the frontend calls the "Instructor Authentication Code".
    class_code = serializers.CharField(required=False, allow_blank=True)

    # ---- only used when role == "INSTITUTION" ------------------------------
    institution_name = serializers.CharField(required=False, allow_blank=True)
    institution_type = serializers.CharField(required=False, allow_blank=True)
    country = serializers.CharField(required=False, allow_blank=True)
    position = serializers.CharField(required=False, allow_blank=True)
    department = serializers.CharField(required=False, allow_blank=True)

    def validate_email(self, value):
        # Two different roles can never share an email - this mirrors the
        # sign-up.html check "This email is already registered."
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("This email is already registered.")
        return value

    def validate(self, data):
        role = data["role"]

        if role == "INSTRUCTOR":
            code = data.get("institution_code", "").strip()
            if not code:
                raise serializers.ValidationError({"institution_code": "Institution authentication code is required."})
            # Look the institution up BY its code. If nothing matches, the
            # code is wrong - this is the same message the old frontend
            # showed for a bad hard-coded code.
            institution = Institution.objects.filter(institution_code__iexact=code).first()
            if not institution:
                raise serializers.ValidationError({"institution_code": "Invalid institution code. Please contact your admin."})
            data["_institution"] = institution

        elif role == "STUDENT":
            code = data.get("class_code", "").strip()
            if not code:
                raise serializers.ValidationError({"class_code": "Instructor authentication code is required."})
            instructor = Instructor.objects.filter(class_code__iexact=code).first()
            if not instructor:
                raise serializers.ValidationError({"class_code": "Invalid authentication code. Please contact your instructor."})
            data["_instructor"] = instructor

        elif role == "INSTITUTION":
            for field in ("institution_name", "institution_type", "country", "position"):
                if not data.get(field, "").strip():
                    raise serializers.ValidationError({field: "This field is required."})

        return data

    def create(self, validated_data):
        # Step 1: every role creates a User row first. username = email
        # because the frontend never asks for a separate username.
        user = User.objects.create_user(
            username=validated_data["email"],
            email=validated_data["email"],
            password=validated_data["password"],
            name=validated_data["name"],
            role=validated_data["role"],
        )

        role = validated_data["role"]

        # Step 2: create the ONE matching profile row for that role.
        if role == "INSTITUTION":
            profile = Institution.objects.create(
                user=user,
                institution_name=validated_data["institution_name"],
                institution_type=validated_data["institution_type"],
                country=validated_data["country"],
                position=validated_data["position"],
            )
            department = validated_data.get("department", "").strip()
            if department:
                InstitutionListItem.objects.create(
                    institution=profile, category="DEPARTMENT", value=department
                )

        elif role == "INSTRUCTOR":
            profile = Instructor.objects.create(
                user=user, institution=validated_data["_institution"]
            )

        else:  # STUDENT
            instructor = validated_data["_instructor"]
            profile = Student.objects.create(
                user=user, institution=instructor.institution, instructor=instructor
            )

        return {"user": user, "profile": profile}


# ---------------------------------------------------------------------------
# "WHO AM I" (used right after login, and to refresh the topbar user-badge)
# ---------------------------------------------------------------------------
class MeSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "name", "email", "role"]


# ---------------------------------------------------------------------------
# PROFILE SERIALIZERS
# ---------------------------------------------------------------------------
class InstitutionSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="user.name", read_only=True)
    email = serializers.CharField(source="user.email", read_only=True)

    class Meta:
        model = Institution
        fields = [
            "id", "name", "email", "institution_name", "institution_type",
            "country", "position", "institution_code", "is_verified", "created_at",
        ]
        # A junior-dev safety net: institution_code and is_verified are
        # generated/controlled by the backend, never sent by the frontend.
        read_only_fields = ["institution_code", "is_verified"]


class InstructorSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="user.name", read_only=True)
    email = serializers.CharField(source="user.email", read_only=True)
    institution_name = serializers.CharField(source="institution.institution_name", read_only=True)
    student_count = serializers.SerializerMethodField()

    class Meta:
        model = Instructor
        fields = [
            "id", "name", "email", "institution", "institution_name",
            "class_code", "student_count", "created_at",
        ]
        read_only_fields = ["class_code"]

    def get_student_count(self, obj):
        return obj.students.count()


class StudentSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="user.name", read_only=True)
    email = serializers.CharField(source="user.email", read_only=True)
    instructor_name = serializers.CharField(source="instructor.user.name", read_only=True)

    class Meta:
        model = Student
        fields = ["id", "name", "email", "institution", "instructor", "instructor_name", "created_at"]


# ---------------------------------------------------------------------------
# INSTITUTION LIST ITEMS (departments / courses / levels / types chips)
# ---------------------------------------------------------------------------
class InstitutionListItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = InstitutionListItem
        fields = ["id", "category", "value"]


# ---------------------------------------------------------------------------
# SESSIONS / SUBTOPICS (instructor-session.html + student.js)
# ---------------------------------------------------------------------------
class SubtopicSerializer(serializers.ModelSerializer):
    class Meta:
        model = Subtopic
        fields = ["id", "name", "resource_link"]


class SessionSerializer(serializers.ModelSerializer):
    # "subtopics" is written by the frontend as a plain list of
    # {name, resource_link} objects when a session is published - see
    # the create() override below for how that list becomes real rows.
    subtopics = SubtopicSerializer(many=True)
    subtopic_count = serializers.IntegerField(source="subtopics.count", read_only=True)

    class Meta:
        model = Session
        fields = ["id", "instructor", "date", "is_published", "subtopics", "subtopic_count", "created_at"]
        read_only_fields = ["instructor"]

    def create(self, validated_data):
        subtopics_data = validated_data.pop("subtopics")
        session = Session.objects.create(**validated_data)
        for subtopic in subtopics_data:
            Subtopic.objects.create(session=session, **subtopic)
        return session


# ---------------------------------------------------------------------------
# PROGRESS (a student self-rating one subtopic)
# ---------------------------------------------------------------------------
class ProgressSerializer(serializers.ModelSerializer):
    subtopic_name = serializers.CharField(source="subtopic.name", read_only=True)

    class Meta:
        model = Progress
        fields = ["id", "subtopic", "subtopic_name", "student", "rating", "updated_at"]
        read_only_fields = ["student"]


# ---------------------------------------------------------------------------
# CHAT
# ---------------------------------------------------------------------------
class ChatMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source="sender.name", read_only=True)
    sender_role = serializers.CharField(source="sender.role", read_only=True)

    class Meta:
        model = ChatMessage
        fields = ["id", "instructor", "sender", "sender_name", "sender_role", "content", "sent_at"]
        read_only_fields = ["sender", "instructor"]


# ---------------------------------------------------------------------------
# RESOURCES (resources-library.html)
# ---------------------------------------------------------------------------
class ResourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Resource
        fields = [
            "id", "instructor", "title", "description", "resource_type",
            "file", "external_url", "uploaded_at",
        ]
        read_only_fields = ["instructor"]

    def validate(self, data):
        # A resource needs SOMETHING to open: either an uploaded file or
        # an outside link. This mirrors common sense, not any specific
        # line in the frontend, but stops empty/broken resources.
        if not data.get("file") and not data.get("external_url"):
            raise serializers.ValidationError("Provide either a file upload or an external URL.")
        return data
