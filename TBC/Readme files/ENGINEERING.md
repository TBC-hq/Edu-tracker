# EduTrack Pro — Engineering Documentation

I build this readme file for the maintenance in the TBC engineers
Audience: developers who will read, maintain, or extend this codebase.

## Architecture Overview

```
+----------------------+        JSON over HTTP        +------------------------+
|   Frontend            |  ------------------------->  |   Backend               |
|   (static HTML/CSS/JS)|  <-------------------------  |   Django + DRF          |
|   no build step       |        (fetch/JWT)            |   SQLite (dev)          |
+----------------------+                               +------------------------+
```

- The **frontend** is a set of static files with no build step (no
  npm, no bundler). Every page loads `app.js` first, which exposes a
  global `App` object and an `App.api()` helper used by every other
  script.
- The **backend** is a single Django project (`edu_tracker/`) with a
  single Django app (`tracker/`). One app was chosen deliberately —
  every model here (institutions, instructors, students, sessions,
  chat, resources) is tightly coupled and read/written by the same 3
  dashboards, so splitting it into multiple apps would only add import
  overhead without any real separation of concerns.
- Authentication is **stateless JWT** (`djangorestframework-simplejwt`).
  The backend never stores server-side sessions for API requests; every
  request carries `Authorization: Bearer <token>`.

## Backend — Data Model

All models live in `tracker/models.py`. Below is the schema in plain
English; see the file itself for line-by-line comments.

| Model                 | Purpose                                                                 | Key relationships |
|------------------------|--------------------------------------------------------------------------|--------------------|
| `User`                 | Extends Django's `AbstractUser`. Adds `role` and `name`. Login uses `email` (`USERNAME_FIELD = "email"`). | - |
| `Institution`          | One school. Has an auto-generated unique `institution_code`.            | `OneToOne -> User` |
| `InstitutionListItem`  | A single "chip" (department / course / level / type) belonging to one institution. One table, 4 categories - see #4. | `FK -> Institution` |
| `Instructor`           | One teacher. Has an auto-generated unique `class_code`.                  | `OneToOne -> User`, `FK -> Institution` |
| `Student`              | One learner. Joined a specific instructor's class via `class_code`.      | `OneToOne -> User`, `FK -> Institution`, `FK -> Instructor` |
| `Session`              | One dated "class meeting" published by an instructor.                    | `FK -> Instructor` |
| `Subtopic`             | One topic covered in a session, with an optional resource link.          | `FK -> Session` |
| `Progress`             | A student's self-rating (`HIGH`/`MODERATE`/`WEAK`) for one subtopic.      | `FK -> Subtopic`, `FK -> Student` |
| `ChatMessage`          | One message in an instructor's single class-wide chat room.               | `FK -> Instructor`, `FK -> User (sender)` |
| `Resource`             | A file upload or external link shared by an instructor.                    | `FK -> Instructor` |

### Why one `InstitutionListItem` table instead of four?

`Department`, `Course`, `Level`, and `Type` all behave identically in
the frontend (type a value, click add, click the `x` to remove). Four
near-identical tables (and 4x the serializers/views) would only add
maintenance cost. One table with a `category` field keeps the code
DRY (Don't Repeat Yourself) while remaining trivial to query
(`InstitutionListItem.objects.filter(category="DEPARTMENT")`).

### Why is `Progress` separate from a generic "Score" model?

A student's self-rating is **not** an instructor-graded exam score —
it is a self-assessment. Conflating the two would force awkward fields
("who graded this? nobody, the student did") onto a single table. Two
small, honest models are simpler than one overloaded one.

### Join codes, not admin approval

`Institution.institution_code` and `Instructor.class_code` are
auto-generated (`generate_institution_code()` / `generate_class_code()`
in `models.py`) random 6-character codes. Registration
(`RegisterSerializer.validate()`) looks up the parent record **by**
that code — this means the code itself is both the invitation and the
proof of membership, so no separate "select your institution from a
dropdown" UI is needed.

## Backend — Request Lifecycle

- `tracker/urls.py` maps a URL to a view (or a DRF router maps it to
   a `ViewSet` action).
- `permissions.py` classes run first and reject the request early if
   the logged-in user's `role` doesn't match what the endpoint requires.
- The view (in `views.py`) fetches/creates model objects — always
   scoped to the current user via `get_queryset()` overrides, e.g. an
   instructor only ever sees `Session.objects.filter(instructor__user=self.request.user)`.
- A serializer (in `serializers.py`) converts the model objects to/from JSON.

## API Reference

Base URL in development: `http://127.0.0.1:8000/api`

All endpoints except `auth/register/` and `auth/login/` require the
header `Authorization: Bearer <access_token>`.

### Health
| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/health/` | anyone | Returns `{"status": "ok"}` - use this to confirm the backend is reachable at all. |

### Auth
| Method | Path | Who | Body / Notes |
|---|---|---|---|
| POST | `/auth/register/` | anyone | `{name, email, password, role, ...role fields}` |
| POST | `/auth/login/` | anyone | `{email, password}` returns `{access, refresh, role, name, email}` |
| POST | `/auth/login/refresh/` | anyone with a refresh token | `{refresh}` returns `{access}` |
| GET | `/auth/me/` | any logged-in user | current user's `{id, name, email, role}` |
| PATCH | `/auth/me/` | any logged-in user | update own `name`/`email` |
| POST | `/auth/change-password/` | any logged-in user | `{current_password, new_password}` |

### Institution
| Method | Path | Notes |
|---|---|---|
| GET/POST | `/institution/list-items/?category=DEPARTMENT|COURSE|LEVEL|TYPE` | chips |
| DELETE | `/institution/list-items/<id>/` | remove one chip |
| GET | `/institution/directory/` | `{students: [...], instructors: [...]}` |
| GET | `/institution/stats/` | totals + `active_today` |

### Instructor
| Method | Path | Notes |
|---|---|---|
| GET/POST | `/instructor/sessions/` | publish `{date, subtopics: [{name, resource_link}]}` |
| GET | `/instructor/students/` | roster |
| GET | `/instructor/stats/` | dashboard stat cards |
| GET | `/instructor/analytics/` | class average + per-topic mastery |
| GET/POST | `/chat/messages/` | shared with the instructor's students |
| GET/POST | `/resources/` | file upload OR `external_url` |

### Student
| Method | Path | Notes |
|---|---|---|
| GET | `/student/sessions/` | published sessions for their class |
| GET/POST | `/student/progress/` | POST upserts one `{subtopic, rating}` |
| GET | `/student/stats/` | average score, strengths, weaknesses |
| GET | `/student/history/` | per-session mastery breakdown |

### General Admin
| Method | Path | Notes |
|---|---|---|
| GET | `/admin/institutions/` | list every institution |
| POST | `/admin/institutions/<id>/verify/` | mark verified |

Pagination is **disabled project-wide** (`REST_FRAMEWORK` in
`settings.py`) - every list endpoint returns a plain JSON array, never
a `{results: [...]}` wrapper, to keep frontend code simple.

## Frontend Architecture

- `app.js` - loaded on every page. Exposes:
  - `App.api(path, {method, body})` - the single fetch wrapper every
    page uses. Adds the JWT header, JSON-encodes the body, and
    auto-refreshes an expired access token once before retrying.
  - `App.getUser()/setUser()` - a small `{name, email, role}` snapshot
    kept in `localStorage` purely for instant UI display (avatar,
    name) - **not** a source of truth; the backend always is.
  - `App.logout()`, `App.showToast()`, `App.formatDate()`.
- Each dashboard has one JS file (`institution.js`, `instructor.js`,
  `student.js`) that owns all data-fetching + rendering for that role,
  reused across every page for that role (e.g. `instructor.js` is
  loaded on `instructor-dashboard.html`, `instructor-session.html`,
  and `instructor-student.html`).
- A few pages with page-specific behaviour (`instructor-chat.html`,
  `instructor-analysis.html`, `instructor-settings.html`,
  `resources-library.html`) keep a short **inline** `<script>` instead
  of a shared file, since that logic isn't reused anywhere else.

### Role casing convention

The backend's `role` field is uppercase (`"INSTRUCTOR"`) to match
Django's `TextChoices` convention. The frontend's page-guard scripts
were already written to compare against lowercase (`"instructor"`).
Rather than rewrite every guard script, `login.html` lower-cases the
role **once**, right after login, before saving it via `App.setUser()`.
Every other page reads it already-lowercased.

## Known Simplifications / Where to Extend

- **Chat is polling-based** (`setInterval(loadMessages, 5000)`), not
  real-time. For true real-time delivery, swap this for Django
  Channels + WebSockets.
- **No account deletion endpoint** - the "Delete Account" button only
  logs the user out. Add `DELETE /api/auth/me/` if you need real
  self-deletion.
- **No admin approval workflow UI** - `Institution.is_verified` exists
  and `/api/admin/institutions/<id>/verify/` works, but no frontend
  page currently calls it (there is no "General Admin" dashboard in
  the supplied frontend).
- **SQLite is dev-only.** For production, change only
  `DATABASES` in `edu_tracker/settings.py` (e.g. to PostgreSQL) -
  nothing else in the codebase needs to change.
- **File uploads** (`Resource.file`) are stored on local disk under
  `media/`. For production, point file storage at S3 or similar.

## Testing

A full end-to-end smoke test (register, login, publish session, rate
progress, chat, resources, profile update, password change) was run
against every endpoint using DRF's `APIClient` test client before this
handoff. See `USER_GUIDE.md` for how to run `python manage.py check`
and the dev server yourself.
