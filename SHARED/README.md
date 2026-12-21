# Julie shared contracts

The authoritative API reference is `../BACKEND/docs/API.md`. The server remains the source of truth for authentication, role permissions, validation, grading, access grants, and payment state.

## Client integration rules

- Use the same deployed HTTPS origin for the web app and API.
- Session authentication is an HttpOnly, SameSite=Lax cookie; clients must retain the cookie jar securely.
- Every non-GET request must send `X-Requested-With: julie` and `Content-Type: application/json`.
- Never put admin roles, payment status, quiz answers, or permission decisions in client-side trust logic. The backend enforces these.
- Do not hardcode API secrets, payment secrets, AI keys, database passwords, or signing keys in client apps.
- Android development emulator default API URL is `http://10.0.2.2:3000`; use an HTTPS production URL for release builds.
