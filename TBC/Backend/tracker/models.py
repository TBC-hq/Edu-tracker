# tracker/models.py
#
# This file describes every "table" our database will have.
# In Django, one Python class = one database table.
# Each class attribute (e.g. name = models.CharField(...)) = one column.
#
# IMPORTANT - THIS FILE WAS DESIGNED BY READING THE ACTUAL FRONTEND FILES
# (app.js, institution.js, instructor.js, student.js, login.html, sign-up.html,
# resources-library.html, instructor-*.html). Every model below exists
# because something on screen needs it. Where the frontend currently
# fakes data with a hard-coded JavaScript array, we build a real table
# so the junior developer can replace the fake array with a fetch() call.

import random
import string

from django.contrib.auth.models import AbstractUser
from django.db import models


def generate_code(prefix):
    """
    Small helper used by Institution and Instructor below to create a
    random join code, e.g. "INST-7K2M9P". We keep this as one shared
    function instead of copy-pasting the same 3 lines twice - that is
    the whole reason it lives outside any class.
    """
    random_part = "".join(random.choices(string.ascii_uppercase + string.digits, k=6))
    return f"{prefix}-{random_part}"


def generate_institution_code():
    # A plain function (NOT a lambda) is used here on purpose - Django
    # needs to write this default into a migration file, and it can only
    # do that for a real, importable function, not an anonymous lambda.
    return generate_code("INST")


def generate_class_code():
    return generate_code("CLASS")


# ---------------------------------------------------------------------------
# 1. USER MODEL
# ---------------------------------------------------------------------------
# Django already ships a User model (password hashing, login, etc.).
# We EXTEND it (instead of building login/security from scratch) and add
# only the 2 things the frontend actually needs on every account:
# "role" (so the backend/frontend knows which dashboard to show) and
# "name" (the sign-up form only ever asks for ONE full name field, e.g.
# "Adebayo Oluwafemi" - not separate first/last name boxes - so we give
# the database ONE field to match, instead of forcing the frontend to
# split a name it never split in the first place).
class User(AbstractUser):
    class Role(models.TextChoices):
        GENERAL = "GENERAL", "General Admin"       # the platform owner / super-admin
        INSTITUTION = "INSTITUTION", "Institution"
        INSTRUCTOR = "INSTRUCTOR", "Instructor"
        STUDENT = "STUDENT", "Student"

    role = models.CharField(max_length=20, choices=Role.choices)
    name = models.CharField(max_length=150)

    # NOTE ON LOGIN: the login/sign-up pages only ask for EMAIL, never a
    # separate "username". Django's built-in User still HAS a "username"
    # column (we keep it, and registration quietly sets username = email
    # so the column is always filled), but we tell Django to actually
    # LOG PEOPLE IN with their email instead, using USERNAME_FIELD below.
    # This means login.html's email box maps directly onto real Django
    # authentication - no extra translation layer needed.
    email = models.EmailField(unique=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]

    def __str__(self):
        return f"{self.name} ({self.role})"


# ---------------------------------------------------------------------------
# 2. INSTITUTION PROFILE
# ---------------------------------------------------------------------------
# Matches the "institution" fields collected on sign-up.html:
# institution name, institution type, country, the signer's position,
# and an optional starting department.
class Institution(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="institution_profile")
    institution_name = models.CharField(max_length=255)
    institution_type = models.CharField(max_length=100, blank=True)  # e.g. "University", "College"
    country = models.CharField(max_length=100, blank=True)
    position = models.CharField(max_length=100, blank=True)          # e.g. "Dean", "HOD"

    # This is the code an INSTRUCTOR types into "Institution Authentication
    # Code" on sign-up.html. It is generated automatically so every
    # institution gets its OWN unique code (the current frontend used one
    # hard-coded code "INST-2026-UNILAG" for every institution - we
    # replace that with a real, unique code per institution).
    institution_code = models.CharField(max_length=20, unique=True, default=generate_institution_code)

    is_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.institution_name


# ---------------------------------------------------------------------------
# 3. INSTITUTION SETTINGS (departments / courses / levels / types)
# ---------------------------------------------------------------------------
# On the Institution dashboard, an admin can add/remove "chips" in 4
# separate lists: Departments, Courses, Levels, Types. All 4 lists work
# EXACTLY the same way (type text, click add, click x to remove), so
# instead of 4 near-identical tables we use ONE table with a "category"
# column. This is less code to write, test, and maintain.
class InstitutionListItem(models.Model):
    class Category(models.TextChoices):
        DEPARTMENT = "DEPARTMENT", "Department"
        COURSE = "COURSE", "Course"
        LEVEL = "LEVEL", "Level"
        TYPE = "TYPE", "Type"

    institution = models.ForeignKey(Institution, on_delete=models.CASCADE, related_name="list_items")
    category = models.CharField(max_length=20, choices=Category.choices)
    value = models.CharField(max_length=150)

    class Meta:
        # Stops an institution from adding "Computer Science" as a
        # department twice.
        unique_together = ("institution", "category", "value")

    def __str__(self):
        return f"{self.institution.institution_name} - {self.category}: {self.value}"


# ---------------------------------------------------------------------------
# 4. INSTRUCTOR PROFILE
# ---------------------------------------------------------------------------
class Instructor(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="instructor_profile")
    institution = models.ForeignKey(Institution, on_delete=models.CASCADE, related_name="instructors")

    # This is the code a STUDENT types into "Instructor Authentication
    # Code" on sign-up.html - it identifies which instructor/class the
    # student is joining (this replaces the old shared code
    # "PROF-JOHNSON-2026" that every student used to share).
    class_code = models.CharField(max_length=20, unique=True, default=generate_class_code)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.name} - {self.institution.institution_name}"


# ---------------------------------------------------------------------------
# 5. STUDENT PROFILE
# ---------------------------------------------------------------------------
class Student(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="student_profile")
    institution = models.ForeignKey(Institution, on_delete=models.CASCADE, related_name="students")
    instructor = models.ForeignKey(Instructor, on_delete=models.CASCADE, related_name="students")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.name} - {self.instructor.user.name}'s class"


# ---------------------------------------------------------------------------
# 6. SESSION + SUBTOPIC
# ---------------------------------------------------------------------------
# On instructor-session.html, an instructor picks a DATE and adds a list
# of "subtopics" (a name + an optional resource link) then "publishes"
# it. Students then see that list on their side and rate themselves.
class Session(models.Model):
    instructor = models.ForeignKey(Instructor, on_delete=models.CASCADE, related_name="sessions")
    date = models.DateField()
    is_published = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        # One instructor can only have ONE session per calendar date
        # (matches the frontend's "session for this date already exists"
        # warning in instructor.js -> createSession()).
        unique_together = ("instructor", "date")
        ordering = ["-date"]

    def __str__(self):
        return f"{self.instructor.user.name} - {self.date}"


class Subtopic(models.Model):
    session = models.ForeignKey(Session, on_delete=models.CASCADE, related_name="subtopics")
    name = models.CharField(max_length=255)
    resource_link = models.URLField(blank=True)

    def __str__(self):
        return self.name


# ---------------------------------------------------------------------------
# 7. PROGRESS (a student's self-rating for one subtopic)
# ---------------------------------------------------------------------------
# On student.js, a student picks one of 3 ratings for each subtopic:
# "high" / "moderate" / "weak". This is a SELF-assessment, not an
# instructor-given score - that is why it lives in its own simple table
# instead of reusing an "assessment/score" design meant for graded exams.
class Progress(models.Model):
    class Rating(models.TextChoices):
        HIGH = "HIGH", "High Assurance"
        MODERATE = "MODERATE", "Moderate"
        WEAK = "WEAK", "Needs Work"

    subtopic = models.ForeignKey(Subtopic, on_delete=models.CASCADE, related_name="progress_entries")
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="progress_entries")
    rating = models.CharField(max_length=20, choices=Rating.choices)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        # A student rates each subtopic ONCE. Re-saving updates the
        # existing rating instead of creating a duplicate row.
        unique_together = ("subtopic", "student")

    def __str__(self):
        return f"{self.student.user.name} - {self.subtopic.name}: {self.rating}"


# ---------------------------------------------------------------------------
# 8. CHAT MESSAGE
# ---------------------------------------------------------------------------
# instructor-chat.html shows one shared chat feed for an instructor and
# all of their students - like a single class group chat. We identify
# "which chat" a message belongs to using the instructor (every
# instructor has exactly one class-wide chat room).
class ChatMessage(models.Model):
    instructor = models.ForeignKey(Instructor, on_delete=models.CASCADE, related_name="chat_messages")
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name="sent_messages")
    content = models.TextField()
    sent_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["sent_at"]

    def __str__(self):
        return f"{self.sender.name}: {self.content[:30]}"


# ---------------------------------------------------------------------------
# 9. RESOURCE (resources-library.html)
# ---------------------------------------------------------------------------
class Resource(models.Model):
    class ResourceType(models.TextChoices):
        PDF = "PDF", "PDF"
        VIDEO = "VIDEO", "Video"
        LINK = "LINK", "Link"
        DOCUMENT = "DOCUMENT", "Document"

    instructor = models.ForeignKey(Instructor, on_delete=models.CASCADE, related_name="resources")
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    resource_type = models.CharField(max_length=20, choices=ResourceType.choices)

    # A resource is EITHER an uploaded file OR an external link -
    # both are optional here, but the serializer (see serializers.py)
    # checks that at least one of the two was provided.
    file = models.FileField(upload_to="resources/", blank=True, null=True)
    external_url = models.URLField(blank=True)

    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title
