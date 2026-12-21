# Readiness report

This is a verification record, not a production certification or independent security audit.

## Verified in this packaging run

| Area | Evidence |
|---|---|
| Backend automated tests | `npm test`: 93 passed, 0 failed. Local run used Node 22.16 with `NODE_OPTIONS=--experimental-strip-types`; the supported deployment baseline is Node 22.18+. |
| HTTP server | Production-mode smoke test: `/api/health` returned HTTP 200 and `/` served the web client with HTTP 200. |
| Request body limit | Oversized requests are drained before returning 413; the platform-hardening regression test passes. |
| Frontend JavaScript syntax | `node --check` passed for `WEB/public/app.js` and `WEB/public/theme.js`. |

## Not verified or incomplete

- Android project source is included. The Compose `weight` import that failed in the first GitHub build has been corrected, but a fresh APK compilation and real-device testing have not yet been completed. The GitHub Actions workflow builds a debug APK artifact after the package is pushed.
- Native iOS, macOS and Windows applications are not implemented.
- Docker image build and deployment were not run in this environment.
- Live payment provider integration is not configured. The backend supports priced checkout records and signed webhook processing, but the operator still needs to implement/connect the provider's money-movement and webhook workflow.
- Live AI provider integration is not configured or tested; automated tests use a fake provider.
- PostgreSQL/Prisma migration is not implemented; SQLite is the runtime database.
- HTTPS/reverse proxy, persistent disk, production secrets, backups on the target host, restore rehearsal, monitoring, performance/load testing and independent security review remain deployment tasks.
- Firebase auth, email verification, password reset and MFA are not built.

## Before public launch

1. Deploy to a staging server over HTTPS with a persistent volume.
2. Configure production secrets and verify secure cookies/HSTS through the real reverse proxy.
3. Create the first admin account using the documented server-side promotion command.
4. Run a complete role-by-role acceptance test on desktop and real Android devices.
5. Configure payment and AI providers in test mode and verify their full workflows.
6. Take a backup and rehearse restoring it to a separate environment.
7. Arrange independent security review, monitoring and incident ownership.

SQLite is currently single-instance/single-writer oriented. Do not run multiple application replicas against one SQLite file.
