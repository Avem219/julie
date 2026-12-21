# Verification results — 20 December 2026

## Passed

- Backend automated test suite: **93 passed, 0 failed**.
- Production-mode HTTP smoke test: `GET /api/health` returned `200` with `{"status":"ok"}`.
- Web client smoke test: `GET /` returned `200` and served the Julie HTML document.
- Oversized HTTP request regression: the request-body parser now drains the full request before returning `413`; the existing platform-hardening test passes.
- Source ZIP integrity: checked after archive creation.

The local test environment had Node `v22.16.0`, so the suite was run with `NODE_OPTIONS=--experimental-strip-types`. The project/CI minimum remains Node `22.18.0`.

## Not yet passed / cannot be claimed

- Android Gradle build: not run; this environment has no Android SDK or Gradle, and external dependency downloads are unavailable. The repository's existing Julie release workflow builds and publishes a debug APK artifact after this source package is imported.
- Android device/emulator QA: not run.
- Docker image build: not run because Docker is unavailable here.
- iOS/macOS/Windows native builds: not implemented.
- Live payment and AI integrations: require real provider credentials and deployment configuration.
- PostgreSQL: not implemented; SQLite remains the actual runtime database.

A passing backend test suite does not certify a live production deployment. Follow `BACKEND/docs/DEPLOYMENT.md` and `BACKEND/docs/READINESS.md` before public launch.


## Reverification and correction — 21 December 2026

- Re-ran the complete backend suite from the packaged `BACKEND/` directory: **93 passed, 0 failed**. Local runtime was Node `v22.16.0` with `NODE_OPTIONS=--experimental-strip-types`; GitHub CI is configured for Node `22.18.0`, the documented minimum.
- Re-ran `node --check` for `WEB/public/app.js` and `WEB/public/theme.js`: both passed.
- Started the backend locally with an isolated temporary SQLite path: `GET /api/health` returned `200` with `{"status":"ok"}` and `GET /` returned `200` with the HTML client.
- Corrected Android `MainActivity.kt` by removing the invalid direct import of the scoped `androidx.compose.foundation.layout.weight` extension. The `Modifier.weight(1f)` call remains inside the `Column` scope. This addresses the exact Kotlin compiler error seen in the GitHub run, but a fresh Gradle build is still required to verify the full Android project.
- Kept the repository's existing import/release workflow outside this source ZIP so the import process cannot overwrite the workflow currently executing it. That repository workflow is responsible for extraction, backend tests, Docker build, Android debug build, APK artifact upload, and final commit.
- ZIP integrity and final archive structure are checked when the corrected archive is generated.

## Still not verified

- Android Gradle compilation after the Kotlin import correction and physical-device QA.
- Docker image build and container runtime smoke test (Docker is not installed in this build environment).
- Production deployment, HTTPS configuration, persistent storage, provider credentials, real payment movement, live AI provider behavior, and backup/restore on the target host.
