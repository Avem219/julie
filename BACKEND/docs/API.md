# API reference

Generated from the route registrations in `server/routes-*.ts`. The running server also serves the same table to developers at `GET /api/developer/docs` and in the Developer dashboard.

**Conventions**
- One origin, JSON in and out (file downloads excepted). Sessions use an `HttpOnly`, `SameSite=Lax` cookie (7 days, 30 with `remember: true`; `Secure` in production).
- Every non-GET request must send `X-Requested-With: julie` (CSRF defence) and `Content-Type: application/json`.
- Errors: `{ "error": { "code", "message", "requestId" } }` with 400 validation, 401 unauthenticated, 402 access required, 403 forbidden, 404 not found, 409 conflict, 413 too large, 422 amount mismatch, 429 rate limited, 502/503 upstream or not configured, 500 internal (generic message, details only in server logs).
- Lists accept `?page=&pageSize=&sort=&order=`; sort fields are whitelisted per endpoint. Responses are `{ total, page, pageSize, items }`.
- "Requires" is the permission the server checks before the handler runs (roles map to permissions in `src/lib/rbac/rbac.ts`; no role implies another). Where it says ownership, the handler also enforces visibility/ownership.
- Uploads: `POST /api/courses/:id/resources` takes base64 in JSON (`filename`, `mime`, `data`).
- `/api/v1/*` authenticates with `Authorization: Bearer <api key>` instead of a session.

| Method | Path | Requires |
|---|---|---|
| GET | `/api/admin/ai-stats` | analytics:read |
| GET | `/api/admin/analytics` | analytics:read |
| GET | `/api/admin/audit-logs` | audit:read |
| GET | `/api/admin/developers` | user:read_any |
| GET | `/api/admin/feature-flags` | feature_flag:manage |
| POST | `/api/admin/feature-flags` | feature_flag:manage |
| PATCH | `/api/admin/feature-flags/:key` | feature_flag:manage |
| POST | `/api/admin/grants/:id/revoke` | access_grant:manage |
| GET | `/api/admin/news` | news:manage |
| POST | `/api/admin/news` | news:manage |
| PATCH | `/api/admin/news/:id` | news:manage |
| POST | `/api/admin/notifications/broadcast` | notification:broadcast |
| GET | `/api/admin/overview` | analytics:read |
| GET | `/api/admin/payments` | payment:read |
| GET | `/api/admin/plans` | subscription_plan:manage |
| PATCH | `/api/admin/plans/:code` | subscription_plan:manage |
| GET | `/api/admin/security-events` | security:read |
| GET | `/api/admin/settings` | settings:manage |
| PATCH | `/api/admin/settings` | settings:manage |
| GET | `/api/admin/users` | user:read_any |
| GET | `/api/admin/users/:id` | user:read_any |
| POST | `/api/admin/users/:id/grants` | access_grant:manage |
| POST | `/api/admin/users/:id/roles` | role:manage |
| DELETE | `/api/admin/users/:id/roles/:role` | role:manage |
| PATCH | `/api/admin/users/:id/status` | user:manage |
| POST | `/api/ai/chat` | ai:use |
| GET | `/api/ai/history` | ai:use |
| GET | `/api/attempts` | quiz:attempt |
| POST | `/api/attempts/:id/answers/:qid/override` | signed in (ownership checked in handler) |
| POST | `/api/attempts/:id/submit` | quiz:attempt |
| POST | `/api/auth/change-password` | signed in (ownership checked in handler) |
| POST | `/api/auth/login` | public |
| POST | `/api/auth/logout` | signed in (ownership checked in handler) |
| POST | `/api/auth/logout-others` | signed in (ownership checked in handler) |
| GET | `/api/auth/me` | signed in (ownership checked in handler) |
| POST | `/api/auth/register` | public |
| GET | `/api/auth/session` | public |
| GET | `/api/badges` | signed in (ownership checked in handler) |
| GET | `/api/courses` | course:read |
| POST | `/api/courses` | course:manage_own |
| GET | `/api/courses/:id` | signed in (ownership checked in handler) |
| PATCH | `/api/courses/:id` | signed in (ownership checked in handler) |
| POST | `/api/courses/:id/announcements` | signed in (ownership checked in handler) |
| DELETE | `/api/courses/:id/enroll` | enrollment:self |
| POST | `/api/courses/:id/enroll` | enrollment:self |
| POST | `/api/courses/:id/lessons` | signed in (ownership checked in handler) |
| POST | `/api/courses/:id/quizzes` | signed in (ownership checked in handler) |
| GET | `/api/courses/:id/resources` | signed in (ownership checked in handler) |
| POST | `/api/courses/:id/resources` | signed in (ownership checked in handler) |
| GET | `/api/courses/:id/results` | signed in (ownership checked in handler) |
| GET | `/api/dashboard` | progress:self |
| GET | `/api/developer/apps` | developer:app_manage |
| POST | `/api/developer/apps` | developer:app_manage |
| PATCH | `/api/developer/apps/:id` | developer:app_manage |
| GET | `/api/developer/docs` | docs:read |
| GET | `/api/developer/keys` | api_key:manage_own |
| POST | `/api/developer/keys` | api_key:manage_own |
| DELETE | `/api/developer/keys/:id` | api_key:manage_own |
| POST | `/api/developer/keys/:id/rotate` | api_key:manage_own |
| GET | `/api/developer/logs` | developer:app_manage |
| GET | `/api/developer/overview` | developer:app_manage |
| GET | `/api/feature-flags` | feature_flag:read |
| GET | `/api/goals` | goal:self |
| POST | `/api/goals` | goal:self |
| PATCH | `/api/goals/:id` | goal:self |
| GET | `/api/health` | public |
| GET | `/api/lessons/:id` | signed in (ownership checked in handler) |
| PATCH | `/api/lessons/:id` | signed in (ownership checked in handler) |
| POST | `/api/lessons/:id/complete` | progress:self |
| GET | `/api/news` | public |
| GET | `/api/news/categories` | public |
| GET | `/api/notification-preferences` | notification:self |
| PATCH | `/api/notification-preferences/:category` | notification:self |
| GET | `/api/notifications` | notification:self |
| POST | `/api/notifications/:id/read` | notification:self |
| POST | `/api/notifications/read-all` | notification:self |
| POST | `/api/payments/checkout` | subscription:self |
| POST | `/api/payments/webhook` | signed webhook |
| PATCH | `/api/profile` | signed in (ownership checked in handler) |
| GET | `/api/progress` | progress:self |
| GET | `/api/public-config` | public |
| GET | `/api/quizzes/:id` | signed in (ownership checked in handler) |
| PATCH | `/api/quizzes/:id` | signed in (ownership checked in handler) |
| POST | `/api/quizzes/:id/attempts` | quiz:attempt |
| GET | `/api/quizzes/:id/short-answers` | signed in (ownership checked in handler) |
| GET | `/api/releases` | release:read |
| POST | `/api/releases` | release:manage |
| DELETE | `/api/resources/:id` | signed in (ownership checked in handler) |
| GET | `/api/resources/:id/download` | signed in (ownership checked in handler) |
| GET | `/api/search` | course:read |
| GET | `/api/subjects` | course:read |
| POST | `/api/subjects` | subject:manage |
| PATCH | `/api/subjects/:id` | subject:manage |
| GET | `/api/subscriptions/mine` | subscription:self |
| GET | `/api/subscriptions/plans` | signed in (ownership checked in handler) |
| POST | `/api/subscriptions/trial` | subscription:self |
| POST | `/api/tasks` | task:self |
| PATCH | `/api/tasks/:id` | task:self |
| GET | `/api/teacher/courses` | signed in (ownership checked in handler) |
| GET | `/api/timetable` | timetable:self |
| POST | `/api/timetable` | timetable:self |
| DELETE | `/api/timetable/:id` | timetable:self |
| GET | `/api/v1/courses` | public |
