# Implementation status

Levels: TESTED = automated tests pass; VERIFIED = also exercised in a real browser (Chromium). Nothing is marked production-certified; see `READINESS.md`.

| Area | Status | Notes |
|---|---|---|
| Domain rules (`src/lib`): access, RBAC, quiz grading, XP, streaks, API keys, payments, uploads, time | TESTED | unit tests |
| HTTP server, routing, headers, CSRF, rate limits, error format | VERIFIED | |
| Authentication, sessions, change password, sign out others | VERIFIED | local auth (not Firebase) |
| Authorization on all routes | TESTED | permission matrix + per-feature ownership tests |
| Student screens (dashboard, courses, lessons, quizzes, goals, timetable, progress, news, notifications, tutor, plans, profile, settings, search) | VERIFIED | |
| Badges, progress analytics | TESTED | |
| Teacher tools (courses, lessons, quizzes, resources, announcements, results, short-answer review) | VERIFIED | |
| Admin console (overview, users, roles, grants, plans, content, courses, AI stats, flags, releases, developers, security, logs, payments, settings, broadcast) | VERIFIED | |
| Developer console (overview, applications, keys, usage, logs, releases, flags, performance, docs) | VERIFIED | |
| Uploads (files and links) | VERIFIED | local disk |
| Payments: checkout, signed webhook, idempotency, refunds | TESTED | no real provider; provider integration is yours |
| Julie AI limits, persistence, context rules, failure handling | TESTED | fake provider only; live adapter unverified |
| Backup / restore, production start-up guards | TESTED | |
| Dark and light themes, phone layout | VERIFIED | Chromium only |
| Docker image | NOT VERIFIED | Dockerfile never built |
| PostgreSQL / Prisma / Firebase | NOT BUILT | design reference only |
| Outgoing webhooks, email, password reset, MFA | NOT BUILT | |
