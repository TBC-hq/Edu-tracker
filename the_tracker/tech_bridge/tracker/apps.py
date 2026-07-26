# tracker/apps.py
#
# This tiny file tells Django "the app named 'tracker' exists and here
# is its configuration". Django generates this automatically when you
# run `python manage.py startapp tracker` - shown here so you can see
# it matches what INSTALLED_APPS in settings.py expects.

from django.apps import AppConfig


class TrackerConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "tracker"
