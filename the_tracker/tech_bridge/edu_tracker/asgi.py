"""
asgi.py
-------
ASGI stands for "Asynchronous Server Gateway Interface".
It is the modern alternative to wsgi.py and is needed if you ever add
real-time features later (like live notifications with WebSockets).

We are not using async features yet, so this file stays as Django's
default. You do not need to touch it.
"""
import os
from django.core.asgi import get_asgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'edu_tracker.settings')

application = get_asgi_application()
