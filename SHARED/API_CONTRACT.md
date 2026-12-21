# Julie client API contract (initial)

Refer to `../BACKEND/docs/API.md` for the complete route list and permission requirements.

## Authentication
- `POST /api/auth/login` with `{ "email": "...", "password": "...", "remember": true }`.
- The server sets an HttpOnly `julie_session` cookie. Native clients must retain cookies in a secure cookie jar and must never read or log the session token.
- `GET /api/auth/me` returns the authenticated profile; `GET /api/dashboard` returns the student dashboard.
- `POST /api/auth/logout` ends the current session.

## Requests
- Every write request includes `X-Requested-With: julie` and `Content-Type: application/json`.
- Use TLS/HTTPS in production. Never disable certificate validation.
- Treat server permission checks and server-side quiz grading as authoritative.
