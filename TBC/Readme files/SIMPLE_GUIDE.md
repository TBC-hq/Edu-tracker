# EduTrack Pro — Explained Simply

*No coding knowledge needed to read this. This document explains what
the project does and how its pieces talk to each other, using everyday
language.*

## What is this project?

EduTrack Pro is a website that helps schools track how well students
are learning. It has three types of accounts:

1. **Institution** — the school itself. It manages the list of
   departments, courses, instructors, and students.
2. **Instructor** — a teacher. They plan "sessions" (like a class
   meeting on a certain date) made of a few topics, and share optional
   links (videos, PDFs, etc.) for each topic.
3. **Student** — the learner. After a session, they rate themselves on
   each topic: "I understood this well", "somewhat", or "I need help".

The instructor and the institution can then see, at a glance, how the
whole class (or the whole school) is doing — which topics are landing
well and which ones need to be revisited.

## Two separate pieces working together

Think of this project as having two halves that talk to each other
over the internet, even when they're both running on your own computer:

- **The frontend** is what people actually SEE and click on — the
  pages, buttons, colors, and forms. It is built with HTML (structure),
  CSS (styling), and JavaScript (interactivity). By itself, the
  frontend cannot remember anything permanently.

- **The backend** is the "brain" that remembers everything — every
  account, every session, every rating a student ever gave. It is
  built with Django, a popular Python framework. It doesn't have any
  visual design at all; its only job is to safely store and hand back
  data when asked.

Every time you click a button in the frontend that needs to save or
fetch something (logging in, publishing a session, rating a topic),
the frontend sends a small, structured message to the backend called
an **API request**, and the backend sends a reply back. This
back-and-forth happens in less than a second and is invisible to the
person using the site — they just see the page update.

## Why does the backend use "codes" for sign-up?

To keep things simple and safe without requiring anyone to manually
approve every new account, the system uses join codes:

- When a school (Institution) signs up, the system automatically gives
  them a unique code, like a invite code for a private group chat.
- The school shares that code with its teachers. A teacher types the
  code in when they sign up, which automatically links them to the
  right school — like typing in a Wi-Fi password to join a network.
- Each teacher then gets their OWN code, which they share with their
  students, linking each student to the right teacher's class.

This means no one has to manually connect accounts together by hand —
the codes do it automatically and safely.

## What happens when a student "rates" a topic?

Say an instructor holds a session on July 16th covering "Recursion"
and "Loops". After the session, each student opens their dashboard,
sees those two topics, and picks how confident they feel about each
one (High / Moderate / Needs Work). The backend saves that choice.

Later, the instructor can see (as a percentage) how many students felt
confident about each topic — this is the "Analytics" page. The
institution can see how many sessions are happening across the whole
school, and how many students engaged with today's session — this is
the institution's stats. None of this requires anyone to manually
count anything; the backend calculates it automatically every time the
page is opened.

## What is a "database"?

Imagine a giant, extremely organized filing cabinet. Every account,
every session, every rating gets its own labelled index card, filed in
the right drawer. The backend is the only one allowed to open the
cabinet — the frontend always has to ask the backend "please fetch me
this card" or "please file this new card", it can never touch the
cabinet directly. This keeps the data safe and consistent no matter
how many people are using the site at once.

## In one sentence

**The frontend is the shop window; the backend is the warehouse and
the accountant — the frontend shows things nicely, and the backend
remembers and calculates everything truthfully behind the scenes.**
