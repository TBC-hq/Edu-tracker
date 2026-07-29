from pathlib import Path
from datetime import timedelta

BASE_DIR = Path(__file__).resolve().parent.parent

# SECURITY

# The TBC django security key should be added or if on any local host, it would be generated automatically from 'python manage.py'

SECRET_KEY = "I urge the team to reeplace this with the django geenrated security key"

# DEBUG=True shows detailed error pages - great for development,
# It is recomended to be set to False.

DEBUG = False

ALLOWED_HOSTS = ["localhost", "127.0.0.1", "0.0.0.0"]



# INSTALLED APPS

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    # Third-party apps we added
    "rest_framework",              # turns Django into a JSON API framework
    "rest_framework_simplejwt",    # token-based login for the API
    "corsheaders",                 # allows the separate frontend to call this API

    # TBC app
    "tracker",
]


# MIDDLEWARE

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



# DATABASE

# SQLite is a single file on disk - zero setup, perfect while building
# and testing this project. To move to PostgreSQL later, only THIS
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "db.sqlite3",
    }
}



# PASSWORD VALIDATION (Django defaults - keep these, they are good practice)

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]



# INTERNATIONALISATION (Django defaults)

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True



# STATIC & MEDIA FILES

STATIC_URL = "static/"

# MEDIA files are things USERS upload, like profile pictures.
# MEDIA_URL is the web address prefix; MEDIA_ROOT is the folder on disk.
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"



# OUR CUSTOM USER MODEL

AUTH_USER_MODEL = "tracker.User"



# DJANGO REST FRAMEWORK SETTINGS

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
}



# SIMPLE JWT SETTINGS (token login)

SIMPLE_JWT = {
    # How long a login stays valid before the frontend must silently
    # refresh it using the "refresh" token.
    "ACCESS_TOKEN_LIFETIME": timedelta(hours=1),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
}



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
