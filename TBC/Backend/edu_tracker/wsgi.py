"""
wsgi.py
-------
WSGI stands for "Web Server Gateway Interface".
This file is used when the project is deployed to a real production
server (like Gunicorn on a Linux server). It is the "door" that the
production server knocks on to talk to our Django project.

You do not need to touch this file. It is standard Django boilerplate.
"""
import os
from django.core.wsgi import get_wsgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'edu_tracker.settings')

application = get_wsgi_application()
