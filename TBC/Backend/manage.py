#!/usr/bin/env python
"""
manage.py
---------
This file is Django's command-line helper.
Every time you type a command like:
    python manage.py runserver
    python manage.py makemigrations
    python manage.py migrate
this is the file that receives the command and passes it to Django.

You almost never need to edit this file. It is created automatically
by Django and we are keeping the default version here.
"""
import os
import sys


def main():
    """Run administrative tasks."""
    # This line tells Django where to find our settings.py file.
    # 'edu_tracker.settings' means: look inside the 'edu_tracker' folder
    # (the project package) for a file called settings.py
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'edu_tracker.settings')
    try:
        from django.core.management import execute_from_command_line
    except ImportError as exc:
        raise ImportError(
            "Couldn't import Django. Are you sure it's installed and "
            "available on your PYTHONPATH environment variable? Did you "
            "forget to activate a virtual environment?"
        ) from exc
    # This actually runs the command you typed (e.g. runserver, migrate)
    execute_from_command_line(sys.argv)


if __name__ == '__main__':
    main()
