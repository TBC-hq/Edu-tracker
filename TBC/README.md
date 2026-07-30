# EduTrack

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
└── readme files/
    ├── README.md                       (this file)
    ├── ENGINEERING.md                  (for developers - architecture + API reference)
    ├── SIMPLE_GUIDE.md                 (for non-technical readers)
    ├── USER_GUIDE.md                   (step-by-step local setup)
```

## Some things to be noted!
- If you want to know the whole set up from the reason and to how it work, kindly chech the folder called  `readme files`   
- `ENGINEERING.md` is for the maintence of the project incase the project is in a working environment or deployed into the world. It is mandated the personel or engineer in charge of maintaining this project go through the readme files so as to prevent future unwanted errors.  
- `CHANGLOG.md` talks about error fixed. This was done when i was running this project in my local host and encountered some 404 errors, url call errors, backend-frontend-linking errors, debug=False errors and some other errors. You can read them out incase you want to learn more from my own errors.  
- `USER_GUIDE.md` gives you the 6 stpes to run this project on your local host, not only that, but also on how to deploy it into the world. Kidly follow those steps if you are clloning the project into your computer or working environments  
- `SIMPLE_GUIDE.md` talks about the project, what it does, reason some codes and files were added and how it work generally  
  
## Quick Start

```bash
# Backend
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser # optional, for /admin/
python manage.py runserver

# Frontend (in a second terminal, from the frontend/ folder)
python -m http.server 5500
```

Then open **http://127.0.0.1:5500/index.html** in your browser. The
backend API runs at **http://127.0.0.1:8000/api/**.

Full details, including CORS configuration and common errors, are in
[`docs/USER_GUIDE.md`](USER_GUIDE.md) and the user_guide.md will be shared online soon. Though it is already available, it will soon be integrated into the full project for guiding.

## How sign-up codes work

- Register an **Institution** first → the backend generates a unique
  `institution_code` (e.g. `INST-7K2M9P`).
- Instructors sign up with that `institution_code` to join the institution.
- Each Instructor gets their own `class_code` (e.g. `CLASS-9Q1XZR`).
- Students sign up with a `class_code` to join that instructor's class.

Both codes are visible via the Django admin site at `/admin/` (or via
the API) after the parent account is created.

## Documentation

- [`docs/ENGINEERING.md`](ENGINEERING.md) — architecture, every
  model/endpoint explained, and how to extend the project.

## 📄 License

This is the final frontend and backend project for the edu-tracker, the TBC team should initialize the license so as to include it before launching it on vercel.
