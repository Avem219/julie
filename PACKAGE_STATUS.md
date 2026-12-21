# Julie package status and verification record

## Source and scope

Source basis: public GitHub repository `Avem219/julie`, default branch `main`, inspected commit `c232d2d6fda0b2a72517585b879a233322eefaa1` (17 Dec 2026), plus the locally supplied `julie-app.zip`. The GitHub repository was read only; this package was assembled and modified locally.

The original responsive web client and Node.js/SQLite backend are preserved under `WEB/` and `BACKEND/`. The backend serves the sibling `WEB/public/` directory. The Android project is a native Kotlin/Jetpack Compose shell that loads the full responsive web client from the configured Julie server, so the same server-side roles and features remain authoritative.

## Verification performed in this environment

- Backend automated tests: **93 passed, 0 failed** using the installed Node 22.16 runtime with `NODE_OPTIONS=--experimental-strip-types` and Node's test runner. The supported project baseline is Node 22.18 or later.
- HTTP smoke test: `/api/health` returned HTTP 200 and `/` served the web client with HTTP 200.
- Request-body handling fix: oversized request bodies are drained before returning 413, avoiding a hanging client connection; covered by the platform-hardening test.
- ZIP integrity is checked when the release archive is created.

## Not verified here / external requirements

- Android APK compilation and physical-device QA were not possible in this environment because Android SDK and Gradle are not installed and network access to fetch them is unavailable. The Android Studio project is included. The repository's existing Julie release workflow builds and uploads the debug APK after importing this source ZIP. The APK is not included in this source ZIP.
- Docker image build was not run locally because Docker is unavailable.
- iOS, macOS, and Windows native clients are **not implemented**; their directories are explicit placeholders only.
- PostgreSQL migration is not implemented. Runtime persistence remains SQLite.
- Live payment provider and AI provider credentials/integrations must be configured by the operator; the app reports unconfigured integrations honestly.
- Production deployment still needs an HTTPS domain/reverse proxy, persistent disk, secret configuration, backups/restore rehearsal, monitoring, provider setup, and acceptance testing with real accounts/devices.

This is a tested web/backend source release with an Android hybrid-client project, not a certified production deployment or a completed four-platform native release. Do not describe the Android APK as built until the included CI job or Android Studio produces it successfully.


## 21 December 2026 correction

A corrected replacement archive was prepared after the first Android CI build exposed an invalid explicit import of Compose's scoped `weight` modifier. That import is removed in the corrected `MainActivity.kt`. The storage validation module is preserved at `BACKEND/src/lib/storage/upload-validation.ts`; the importer must not filter out source directories named `storage`. The backend suite was re-run: 93 passed, 0 failed. Android compilation after the correction and Docker image build remain pending GitHub Actions verification. The source ZIP intentionally omits `.github/workflows/`; keep the already-installed repository release workflow intact. See `CORRECTION_NOTES.md` and `VERIFICATION_RESULTS.md`.
