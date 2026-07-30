# EduTrack Pro

A student performance tracking platform with three connected dashboards
— **Institution**, **Instructor**, and **Student** — built on a Django
REST API backend and a plain HTML/CSS/JavaScript frontend.

Instructors publish study "sessions" made of subtopics and optional
resource links. Students self-rate how well they understood each
subtopic. Instructors and institutions get real-time stats and
analytics computed from those ratings. A simple class-wide chat and a
shared resource library round out the experience.

---

## ✨ Features

- **Institution dashboard** — manage departments/courses/levels/types,
  view a directory of your instructors and students, see live stats.
- **Instructor dashboard** — publish dated sessions with subtopics,
  view your student roster, class analytics, a resource library, and a
  class-wide chat.
- **Student dashboard** — view published sessions, self-rate your
  understanding of each subtopic, track your history and progress.
- **Role-based authentication** with JWT (JSON Web Tokens).
- **Self-service, code-gated sign-up**: institutions get an
  auto-generated join code for their instructors; each instructor gets
  their own join code for their students.

## 🧱 Tech Stack

| Layer     | Technology                                   |
|-----------|-----------------------------------------------|
| Backend   | Python 3, Django 5, Django REST Framework      |
| Auth      | djangorestframework-simplejwt (JWT)            |
| Database  | SQLite (default, dev) — swap-in ready for Postgres |
| Frontend  | Plain HTML, CSS, JavaScript (no build step)    |

## 📁 Project Structure

```
edu-tracker/
├── backend/                  # Django project (API)
│   ├── manage.py
│   ├── requirements.txt
│   ├── edu_tracker/          # project settings & root urls
│   └── tracker/              # the one Django "app" - all models/views/etc.
├── frontend/                 # static HTML/CSS/JS (open directly or serve statically)
│   ├── index.html, login.html, sign-up.html, ...
│   ├── app.js                # shared API + auth helper (start here)
│   ├── institution.js / instructor.js / student.js
│   └── *.css
└── docs/
    ├── README.md                       (this file)
    ├── ENGINEERING.md                  (for developers - architecture + API reference)
    ├── SIMPLE_GUIDE.md                 (for non-technical readers)
    ├── USER_GUIDE.md                   (step-by-step local setup)
    ├── Backend_Code_Explained.pdf
    └── Local_Setup_Guide.pdf
```

## 🚀 Quick Start

```bash
# 1. Backend
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser # optional, for /admin/
python manage.py runserver

# 2. Frontend (in a second terminal, from the frontend/ folder)
python -m http.server 5500
```

Then open **http://127.0.0.1:5500/index.html** in your browser. The
backend API runs at **http://127.0.0.1:8000/api/**.

Full details, including CORS configuration and common errors, are in
[`docs/USER_GUIDE.md`](docs/USER_GUIDE.md).

## 🔑 How sign-up codes work

- Register an **Institution** first → the backend generates a unique
  `institution_code` (e.g. `INST-7K2M9P`).
- Instructors sign up with that `institution_code` to join the institution.
- Each Instructor gets their own `class_code` (e.g. `CLASS-9Q1XZR`).
- Students sign up with a `class_code` to join that instructor's class.

Both codes are visible via the Django admin site at `/admin/` (or via
the API) after the parent account is created.

## 📚 Documentation

- [`docs/ENGINEERING.md`](docs/ENGINEERING.md) — architecture, every
  model/endpoint explained, and how to extend the project.
- [`docs/SIMPLE_GUIDE.md`](docs/SIMPLE_GUIDE.md) — a plain-language
  walkthrough of what this project does and how the pieces fit together.
- [`docs/USER_GUIDE.md`](docs/USER_GUIDE.md) — exact, copy-pasteable
  steps to run everything on your own computer.

## 📄 License

This project was built as a learning/demo project. Add your preferred
license here before publishing.
