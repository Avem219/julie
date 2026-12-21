# Implementation status

This table summarizes the feature surface present in the source code. It is not a fresh acceptance-test result for every feature. The exact checks rerun while preparing this package are listed in `READINESS.md` and `../../VERIFICATION_RESULTS.md`.

| Area | Implementation status | Notes |
|---|---|---|
| Domain rules: access, RBAC, quiz grading, XP, streaks, API keys, payments, uploads, time | Implemented; automated tests present | 93 backend tests passed in this packaging run. |
| HTTP server, routing, headers, CSRF, rate limits, error format | Implemented; automated tests present | Health and static-root smoke tests also passed. |
| Authentication and sessions | Implemented | Local authentication; not Firebase. |
| Student, teacher, admin and developer web screens | Implemented in responsive web client | Full manual acceptance testing should be repeated on target devices. |
| Payments | Backend checkout records and signed webhook processing implemented | No live payment provider/money-movement integration configured. |
| Julie AI | Provider adapter and usage/access controls implemented | Live provider credentials and live API validation are not configured. |
| Backup / restore and production startup guards | Implemented; automated tests present | Restore on the production host still needs rehearsal. |
| Android | Kotlin/Compose WebView client source included | Uses the complete responsive web client; APK build/device QA not completed here. The repository's existing Julie release workflow builds the debug APK. |
| iOS / macOS / Windows | Not implemented | Directories are placeholders only. |
| Docker image | Dockerfile included | Build not run in this environment. |
| PostgreSQL / Prisma migration | Not implemented | SQLite remains the runtime database. |
| Email, password reset, MFA | Not implemented | |
