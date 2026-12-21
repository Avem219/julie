# JULIE — cross-platform integration package

This package preserves the existing Julie web application and backend, adds a native Kotlin Android shell that loads the complete responsive web client, and establishes the requested platform directory layout.

## Directories

- `WEB/` — existing responsive web/PWA frontend.
- `BACKEND/` — existing Node.js API, SQLite runtime database layer, domain modules, tests, Prisma schema reference, and documentation.
- `ANDROID/JulieAndroid/` — native Kotlin + Jetpack Compose Android Studio project with a secure WebView shell for the full responsive Julie client.
- `SHARED/` — cross-client API and security integration rules.
- `IOS/`, `MACOS/`, `WINDOWS/` — reserved platform directories with explicit implementation status; native apps are not yet built.

## Run the existing web + backend app

Requirements: Node.js >= 22.18.

```bash
cd BACKEND
npm test
npm start
```

Open `http://localhost:3000`. The backend serves `WEB/public` and its API from the same origin. See `BACKEND/docs/READINESS.md` and `BACKEND/docs/DEPLOYMENT.md` before production use.

## Important implementation status

- SQLite is the implemented runtime database. The Prisma/PostgreSQL schema is reference material, not a completed PostgreSQL migration.
- The Android directory contains a native Kotlin project, but this package does not contain a built or device-verified APK. The repository's existing Julie import/release workflow builds a debug APK after importing this source archive. The workflow is intentionally kept in the repository and is not included in this ZIP, preventing it from overwriting itself.
- iOS, macOS, and Windows are directory scaffolds only.
- Real payment and AI provider credentials, HTTPS deployment, persistent production storage, backup/restore drills, and device QA remain environment-dependent release tasks.
- Never commit `.env`, database credentials, API keys, payment secrets, signing keys, or service-account files.

## Docker

Build from this package root: `docker build -t julie .`. The Dockerfile is included for a repeatable build, but must be built and smoke-tested in your deployment environment before relying on it.
