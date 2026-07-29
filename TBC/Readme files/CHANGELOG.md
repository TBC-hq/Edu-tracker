# Changelog

### The health-check message pointed at a URL that never existed

`GET /` suggested visiting `/api/institutions/` - that endpoint was
never real (a copy-paste mistake in the previous fix). The real
endpoints are under `/api/institution/...` (singular - a logged-in
institution's own data) or `/api/admin/institutions/` (plural -
general-admin only). Fixed: the root message now only points at
`/api/health/`, which always works with zero setup.

### The frontend's own code expected a folder structure that was never fully provided

`login.html` and `app.js` already contained code (inherited unchanged
from the original files) expecting three subfolders:

```js
// login.html
const dashboards = {
    student: './student-pages/student-dashboard.html',
    instructor: './instructor-pages/instructor-dashboard.html',
    institution: './institution-pages/institution-dashboard.html'
};
```

Only the instructor pages were ever supplied, and they were supplied
flat (not inside `instructor-pages/`). `institution-dashboard.html`
and `student-dashboard.html` were never supplied at all - only their
supporting `institution.css`/`institution.js` and
`student.css`/`student.js` were. Signing up as any role would
"succeed" on the backend but land on a broken/missing page immediately
after - which looked exactly like "sign-up isn't working."

**Fix:**
- Moved every instructor page into `instructor-pages/` and corrected
  their `<script src="app.js">` / `<script src="instructor.js">` tags
  to `../app.js` / `../instructor.js`.
- Built `institution-pages/institution-dashboard.html` and
  `student-pages/student-dashboard.html` from scratch, matching every
  element ID `institution.js`/`student.js` already expected, using the
  sidebar + tabbed-section shell that `style.css` (plus
  `institution.css`/`student.css`) were clearly built for.
- Fixed a related bug this uncovered in `student.js`: the "View
  Session" button on the Overview tab now also switches to the
  Sessions tab before loading the session, since they're now separate
  tabs rather than one page.

**These two new dashboard pages are functional placeholders** - if you
have real designed versions of them, swap them in and keep the same
element IDs (listed in the comment at the top of each file).

Re-verified: every `<script src>`/`<link href>` across every HTML file
now resolves to a real file on disk (scanned programmatically, zero
broken references), plus a repeat of the full backend + CORS + `curl`
verification from the previous round.

## Fix round 1 — 404 errors and sign-up not working

Two real bugs were found and fixed:

### CORS was blocking the frontend (this broke sign-up)

`backend/edu_tracker/settings.py` only whitelisted ports `3000` and
`5173` in `CORS_ALLOWED_ORIGINS`, but the setup guide has you run the
frontend on port `5500`. Every `fetch()` call from the frontend
(including sign-up) was silently blocked by the browser with no
visible on-page error — this is why the sign-up button appeared to
"do nothing."

**Fix:** while `DEBUG = True`, the backend now allows requests from
any origin (`CORS_ALLOW_ALL_ORIGINS = True`). This is safe for local
development and means no port will ever need to be manually
whitelisted again. `CORS_ALLOWED_ORIGINS` is kept as a fallback list
for when `DEBUG = False` (production).

### Broken CSS path caused visible 404s in the Network tab

`index.html`, `login.html`, and `sign-up.html` linked their stylesheet
as `./css/style.css`, but the actual file is `style.css` at the
project root (there is no `css/` folder). This produced a real 404 in
the browser's Network tab every time those pages loaded.

**Fix:** corrected the `<link>` tag in all three files to `style.css`.

### No friendly response at the bare backend root

Visiting `http://127.0.0.1:8000/` (with nothing after the slash) — a
very natural thing to try when checking "is my backend running?" —
returned Django's raw, scary-looking "Page not found (404)" screen,
because no view was ever registered for that exact address. This is
almost certainly what "404 error even after enabling DEBUG" refers to
— it wasn't actually a bug in the sense of something being broken, but
it looked like one.

**Fix:** added a friendly JSON response at `/` and a dedicated
`GET /api/health/` endpoint (returns `{"status": "ok"}`) that you can
open any time to confirm the backend is reachable, with zero
ambiguity.

### `ALLOWED_HOSTS` now has sane defaults

Previously `ALLOWED_HOSTS = []`, which technically still works while
`DEBUG = True` (Django auto-allows `localhost`/`127.0.0.1` in that
case) but caused confusion when people tried to "fix" a problem by
editing it. It now explicitly lists
`["localhost", "127.0.0.1", "0.0.0.0"]` so there is nothing left to
guess about.

---

Every fix above was re-verified with:
- A fresh, fully isolated virtual environment (`pip install`, `manage.py check`, `manage.py migrate`).
- A real running `manage.py runserver` process hit with `curl`, including a simulated CORS preflight request from `http://127.0.0.1:5500` (the frontend's port) and a real `POST /api/auth/register/` from that same origin — confirmed `201 Created` with the correct CORS headers.
- A full assertion-based functional test across registration, login, session publishing, and stats endpoints.
- `node --check` on every standalone and inline JavaScript file.
