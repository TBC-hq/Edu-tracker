# tracker/permissions.py
#
# A "permission" class answers ONE question: "is this specific logged-in
# user allowed to do this specific thing?" DRF checks every permission
# class attached to a view BEFORE the view's code runs.
#
# Every class below just looks at request.user.role, which is the field
# we added to the User model in models.py.

from rest_framework.permissions import BasePermission


class IsGeneralAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == "GENERAL")


class IsInstitution(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == "INSTITUTION")


class IsInstructor(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == "INSTRUCTOR")


class IsStudent(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == "STUDENT")
