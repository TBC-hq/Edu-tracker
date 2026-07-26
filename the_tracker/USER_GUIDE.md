# Running EduTrack Pro On Your Own Computer

This guide assumes no prior Django experience. Follow it top to
bottom, in order.

## What you need installed first

- **Python 3.10 or newer** — check with `python --version` (Windows) or
  `python3 --version` (Mac/Linux).
- A code editor (VS Code recommended) — not required, but helpful.
- A modern web browser (Chrome, Edge, Firefox).

You do **not** need Node.js, npm, or any build tool — the frontend is
plain HTML/CSS/JS with no build step.

## Folder layout after unzipping

```
edu-tracker/
├── backend/
├── frontend/
└── docs/
```

## Step 1 — Set up the backend

Open a terminal (Command Prompt / PowerShell / Terminal) and run:

```bash
cd edu-tracker/backend

# Create a virtual environment (an isolated Python install just for this project)
python -m venv .venv

# Activate it
# Windows:
.venv\Scripts\activate
# Mac/Linux:
source .venv/bin/activate

# Install every package the backend needs
pip install -r requirements.txt
```

You should see `(.venv)` appear at the start of your terminal prompt —
that confirms the virtual environment is active.

## Step 2 — Create the database

```bash
python manage.py migrate
```

This creates a file called `db.sqlite3` inside `backend/` — that file
**is** your entire database. You'll see a list of "Applying ...OK"
lines; that means it worked.

## Step 3 — (Optional) create a Django admin login

```bash
python manage.py createsuperuser
```

Follow the prompts (username, email, password). This lets you log
into `http://127.0.0.1:8000/admin/` later to inspect data by hand -
useful for finding a forgotten `institution_code` or `class_code`.

## Step 4 — Start the backend server

```bash
python manage.py runserver
```

Leave this terminal window open. You should see:

```
Starting development server at http://127.0.0.1:8000/
```

Visit `http://127.0.0.1:8000/api/institutions/` in your browser — you
should see a JSON response (not an error page). If you see this, the
backend is working.

## Step 5 — Start the frontend (a second, separate terminal)

The frontend is a set of static files, so it needs its own tiny web
server (opening the HTML files directly with `file://` will NOT work,
because browsers block API requests from `file://` pages).

```bash
cd edu-tracker/frontend
python -m http.server 5500
```

Now open **http://127.0.0.1:5500/index.html** in your browser.

> Using VS Code? The "Live Server" extension does the same job — just
> right-click `index.html` → "Open with Live Server".

## Step 6 — Try it out

1. Go to the **Sign Up** page and create an **Institution** account
   first (you need one before instructors/students can join anything).
2. After signing up, log in as that institution, or open
   `http://127.0.0.1:8000/admin/` (using your superuser login) and open
   **Tracker → Institutions** to find the auto-generated
   `institution_code`.
3. Sign up an **Instructor** account using that code.
4. Look up that instructor's `class_code` the same way (Django admin →
   Instructors), or from the API.
5. Sign up a **Student** account using the `class_code`.
6. Log in as the instructor, publish a session with a couple of
   subtopics, then log in as the student to rate them.

## Common problems and fixes

**"Failed to fetch" errors in the browser console / nothing loads.**
The backend server (Step 4) isn't running, or you're opening the HTML
file directly instead of through `http://127.0.0.1:5500`. Re-check
Steps 4 and 5.

**A red CORS error in the browser console.**
Your frontend is running on a port that isn't in the backend's allowed
list. Open `backend/edu_tracker/settings.py`, find
`CORS_ALLOWED_ORIGINS`, and add your exact frontend address (protocol +
host + port), e.g. `"http://127.0.0.1:5500"`. Save the file and restart
the backend server (Ctrl+C, then `python manage.py runserver` again).

**"That port is already in use."**
Something else is already running on 8000 or 5500. Either close it, or
run on a different port: `python manage.py runserver 8001` (and update
`API_BASE_URL` at the top of `frontend/app.js` to match), or
`python -m http.server 5501`.

**I get "Invalid institution code" / "Invalid authentication code."**
Double-check you copied the exact code (they're case-insensitive, but
must otherwise match exactly) — find it again via `/admin/` if unsure.

**I want to start over with a clean database.**
Stop the backend server, delete `backend/db.sqlite3`, then run
`python manage.py migrate` again. This deletes ALL data.

## Deploying somewhere real (later)

When you're ready to put this online:

1. In `backend/edu_tracker/settings.py`, set `DEBUG = False`, fill in
   `ALLOWED_HOSTS`, replace the placeholder `SECRET_KEY`, and add your
   real frontend's address to `CORS_ALLOWED_ORIGINS`.
2. Swap the `DATABASES` setting to a real database (e.g. PostgreSQL) —
   nothing else in the code needs to change.
3. In `frontend/app.js`, change `API_BASE_URL` to your live backend's
   address.
4. Host the `frontend/` folder on any static host (Netlify, Vercel,
   GitHub Pages, S3, etc.) and the `backend/` folder on any Python host
   (Render, Railway, a VPS, etc.).
