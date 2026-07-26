# edu_tracker/settings.py
#
# This is the CONTROL PANEL of the whole backend: which apps are turned
# on, which database to use, security rules, etc.
# This file replaces the default settings.py that `django-admin
# startproject` generated for you - the sections that are 100% Django
# defaults are kept as-is; the sections we changed/added are clearly
# marked and explained.

from pathlib import Path
from datetime import timedelta

# BASE_DIR points to the top-level project folder (the one with manage.py).
# We use it below to safely build file paths that work on any computer.
BASE_DIR = Path(__file__).resolve().parent.parent

# --------------------------------------------------------------------------
# SECURITY
# --------------------------------------------------------------------------
# SECRET_KEY is used internally by Django (e.g. to sign session cookies).
# KEEP THIS PRIVATE. django-admin startproject already generated a random
# one for you in your real settings.py - do NOT replace it with this
# placeholder. This file only shows WHERE it belongs.
SECRET_KEY = "django-insecure-REPLACE-WITH-YOUR-OWN-GENERATED-KEY"

# DEBUG=True shows detailed error pages - great for development,
# DANGEROUS in production (it can leak code/secrets). Turn this to
# False before the project ever goes live.
DEBUG = True

# Which domain names are allowed to serve this backend.
# These cover every common way of reaching your own machine
# (localhost, 127.0.0.1, and the catch-all 0.0.0.0) so you never need
# to edit this for local development. Add your real domain here later
# when you deploy this somewhere.
ALLOWED_HOSTS = ["localhost", "127.0.0.1", "0.0.0.0"]


# --------------------------------------------------------------------------
# INSTALLED APPS
# --------------------------------------------------------------------------
INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    # ---- Third-party apps we added -------------------------------------
    "rest_framework",              # turns Django into a JSON API framework
    "rest_framework_simplejwt",    # token-based login for the API
    "corsheaders",                 # allows the separate frontend to call this API

    # ---- Our own app ----------------------------------------------------
    "tracker",
]


# --------------------------------------------------------------------------
# MIDDLEWARE
# --------------------------------------------------------------------------
# Middleware runs on EVERY request, in order, before it reaches a view.
# We only added "corsheaders.middleware.CorsMiddleware" - it MUST sit
# near the top of the list (Django's own docs require this) so it can
# add its "you're allowed to call this API" headers before anything else runs.
MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "edu_tracker.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "edu_tracker.wsgi.application"


# --------------------------------------------------------------------------
# DATABASE
# --------------------------------------------------------------------------
# SQLite is a single file on disk - zero setup, perfect while building
# and testing this project. To move to PostgreSQL later, only THIS
# dictionary needs to change (nothing in models.py or views.py changes).
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "db.sqlite3",
    }
}


# --------------------------------------------------------------------------
# PASSWORD VALIDATION (Django defaults - keep these, they are good practice)
# --------------------------------------------------------------------------
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]


# --------------------------------------------------------------------------
# INTERNATIONALISATION (Django defaults)
# --------------------------------------------------------------------------
LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True


# --------------------------------------------------------------------------
# STATIC & MEDIA FILES
# --------------------------------------------------------------------------
STATIC_URL = "static/"

# MEDIA files are things USERS upload, like profile pictures.
# MEDIA_URL is the web address prefix; MEDIA_ROOT is the folder on disk.
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"


# --------------------------------------------------------------------------
# OUR CUSTOM USER MODEL
# --------------------------------------------------------------------------
# Tells Django "don't use your built-in User model, use ours instead"
# (the one with the extra "role" field, defined in tracker/models.py).
# This line MUST be added before the FIRST migration is ever run,
# otherwise Django will complain - see the setup-order note in the PDF guide.
AUTH_USER_MODEL = "tracker.User"


# --------------------------------------------------------------------------
# DJANGO REST FRAMEWORK SETTINGS
# --------------------------------------------------------------------------
REST_FRAMEWORK = {
    # Every request must prove who it is using a JWT token by default.
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
    # Unless a view says otherwise, you must be logged in to use the API.
    # (Registration/login views override this with AllowAny - see views.py)
    "DEFAULT_PERMISSION_CLASSES": (
        "rest_framework.permissions.IsAuthenticated",
    ),
    # We deliberately do NOT turn on pagination. Every list this project
    # returns (a class's students, one instructor's sessions, a chat's
    # messages...) is naturally small, so every list endpoint below
    # simply returns a plain JSON array like [ {...}, {...} ]. This
    # keeps the frontend code simple: no need to dig into a
    # {"results": [...]} wrapper every time a list is fetched.
}


# --------------------------------------------------------------------------
# SIMPLE JWT SETTINGS (token login)
# --------------------------------------------------------------------------
SIMPLE_JWT = {
    # How long a login stays valid before the frontend must silently
    # refresh it using the "refresh" token.
    "ACCESS_TOKEN_LIFETIME": timedelta(hours=1),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
}


# --------------------------------------------------------------------------
# CORS SETTINGS (letting the separate frontend talk to this API)
# --------------------------------------------------------------------------
# Because the frontend (served by e.g. `python -m http.server 5500` or a
# "Live Server" extension) runs on a DIFFERENT address/port than this
# backend (http://127.0.0.1:8000), the browser blocks every fetch()
# call unless we explicitly allow it here.
#
# BUG FIX: earlier versions of this file only whitelisted ports 3000
# and 5173, but the setup guide tells you to run the frontend on port
# 5500 - that mismatch silently blocked EVERY API call (including
# sign-up) with no visible error unless you opened the browser's
# DevTools console. To make sure this entire class of bug can never
# happen again:
#
#   - While DEBUG is True (i.e. you're developing on your own machine),
#     we allow ALL origins. This is safe for local development because
#     nobody outside your computer can reach http://127.0.0.1 anyway.
#   - CORS_ALLOWED_ORIGINS below is kept as a reference/fallback list
#     for when you eventually set DEBUG = False for production - update
#     it with your real frontend's address at that point.
if DEBUG:
    CORS_ALLOW_ALL_ORIGINS = True
else:
    CORS_ALLOWED_ORIGINS = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5500",
        "http://127.0.0.1:5500",
    ]
