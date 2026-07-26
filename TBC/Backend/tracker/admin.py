# tracker/admin.py
#
# Registering a model here makes it visible/editable on Django's
# built-in admin website (http://127.0.0.1:8000/admin/). This is a tool
# for YOU (the developer) to inspect/fix data by hand - the frontend the
# junior developer builds never touches this page, it only uses /api/.

from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import (
    User, Institution, InstitutionListItem, Instructor, Student,
    Session, Subtopic, Progress, ChatMessage, Resource,
)


class CustomUserAdmin(UserAdmin):
    list_display = ("name", "email", "role", "is_staff")
    list_filter = ("role", "is_staff")
    search_fields = ("name", "email")


admin.site.register(User, CustomUserAdmin)
admin.site.register(Institution)
admin.site.register(InstitutionListItem)
admin.site.register(Instructor)
admin.site.register(Student)
admin.site.register(Session)
admin.site.register(Subtopic)
admin.site.register(Progress)
admin.site.register(ChatMessage)
admin.site.register(Resource)
