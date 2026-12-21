# Security notes

## Implemented, and covered by automated tests (`npm test`)
- **Authentication:** scrypt password hashing; random 256-bit session tokens (only their SHA-256 is stored); 7-day sessions (30 with "Remember me"); suspended accounts lose sessions at once; equal-time login for unknown emails; generic login errors; sign-in rate limit; failures logged as security events; changing a password signs out every other session.
- **Authorization:** server-side RBAC on every route. An automated **permission matrix test** walks the live route table and asserts that each guarded route returns 401 to anonymous callers and 403 to a signed-in user who lacks the permission. Ownership rules (teachers only manage their own courses; other users' attempts, goals, tasks, notifications, applications and API keys look nonexistent) are tested per feature. Roles never come from the client; new accounts are always STUDENT; admins are made only by an admin or the local `make-admin` command. No role implies another (a developer is not an admin).
- **Assessments:** students never receive `isCorrect`, explanations or short-answer keys before submission; grading, XP and time limits are server-side; double submission is blocked; questions are immutable after creation.
- **XP:** append-only ledger with idempotency keys; conflicting reuse is rejected; no client-writable XP endpoint exists.
- **Access:** one engine decides premium access and AI limits; expired, revoked, future-dated and malformed grants are ignored.
- **Payments:** price comes from the server; webhooks are HMAC-signed with a replay window and an idempotent state machine; amount mismatches are rejected; payment and subscription change atomically. (Exercised with self-signed test requests only.)
- **API keys:** HMAC-SHA256 with a server pepper, constant-time comparison, shown once, scoped, revocable, rotatable, usage-logged, per-key rate limit.
- **Web:** CSP (`script-src 'self'`; inline styles allowed because colours/progress are set per element), `nosniff`, frame denial, `Referrer-Policy`, HSTS and `Secure` cookies in production, CSRF custom-header check on every write, JSON-only bodies, body size caps, parameterised SQL with whitelisted sort fields, no `innerHTML` anywhere in the client, upload allow-list with magic-byte checks, random storage keys, path-traversal-safe static serving.
- **Audit:** administrative, developer and payment actions go to `audit_logs`, which database triggers make append-only.
- **Production guard rails:** the server will not start in production without `API_KEY_HASH_PEPPER`; seeding sample data is refused in production.

## Known limits (not fixed)
- Rate limiters are in memory (single instance only).
- No email verification, password reset, MFA or account lockout beyond rate limiting.
- Local email-and-password auth, not Firebase. Firebase would be a separate integration.
- SQLite via `node:sqlite` is flagged experimental by Node. Single-writer file, no replication.
- Uploaded files are served only through the app after an access check, but are not virus-scanned.
- No independent penetration test, dependency/supply-chain review (there are no npm dependencies), or load test has been done.
