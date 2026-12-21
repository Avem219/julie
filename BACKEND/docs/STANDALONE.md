# How the app runs

`npm start` runs the whole product with **no npm dependencies**: Node's HTTP server, `node:sqlite` storage, and a plain-JavaScript web client (`../WEB/public/`). Requires Node >= 22.18. See `DEPLOYMENT.md` for production.

## Commands
```
npm start                          run the server (PORT, DATABASE_PATH, ... from the environment)
npm run seed                       fictional sample data (development only; needs JULIE_DEV_SEED_PASSWORD)
npm run make-admin -- me@x.com     promote an existing account to administrator
npm run backup -- file.db          consistent snapshot of the database
npm test                           93 backend tests (no browser needed)
python3 e2e/run.py browser-e2e.py  browser journeys (needs Playwright + Chromium; see e2e/)
```

## What it includes
Student: dashboard, courses and lessons, quizzes with server-side grading, XP / levels / streaks / badges, goals and tasks, timetable, progress, news, notifications and preferences, Julie AI tutor, plans and payments, profile and settings (change password, sign out other devices, dark/light theme).
Teacher: course, lesson, quiz and resource management (files and links), announcements, student results, short-answer review.
Admin: overview dashboard, users and roles, access grants, plans, content, courses and subjects, AI usage, feature flags, releases, developers, security events, audit log, payments, system settings, broadcast notifications.
Developer: overview dashboard, applications, API keys (hashed, scoped, rotatable), usage, request logs, releases, feature flags (read-only), performance since restart, generated API documentation.

## Differences from the original production design
| Topic | This app | Original design (`prisma/`) |
|---|---|---|
| Auth | Email + password (scrypt), server-side sessions | Firebase Auth |
| Database | SQLite file | PostgreSQL via Prisma (schema drafted, never validated or migrated) |
| Rate limits | In memory, one instance; the AI daily quota is persisted and reserved atomically | Shared store |
| Files | Local disk adapter | Pluggable storage |

The Prisma schema in `prisma/` is kept as a design reference for a future PostgreSQL port. It has not been run.
