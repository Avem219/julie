# Julie corrected source package — 21 December 2026

This archive is a corrected replacement for the earlier cross-platform package. It is laid out directly at the ZIP root: `BACKEND/`, `WEB/`, `ANDROID/`, `SHARED/`, `IOS/`, `MACOS/`, `WINDOWS/`, and supporting root files. It does not add an extra enclosing `julie/` directory.

## Corrections included

1. **Android Kotlin compile error:** removed the direct import of `androidx.compose.foundation.layout.weight` from `ANDROID/JulieAndroid/app/src/main/java/ug/syntaxdevelopers/julie/MainActivity.kt`. Compose `weight` is a scoped modifier available within `RowScope` and `ColumnScope`; the WebView's `Modifier.weight(1f)` is already inside a `Column` scope.
2. **Storage source preservation:** `BACKEND/src/lib/storage/upload-validation.ts` is included. Do not exclude directories named `storage` during extraction; only exclude generated/runtime storage data such as uploads.
3. **Workflow safety:** this source ZIP deliberately does not contain `.github/workflows/` files. Keep the already-installed `julie-release.yml` in the repository; it is the single workflow that extracts, tests, builds Docker, builds Android, uploads the APK, and commits only after successful checks. Excluding workflow files prevents an import run from overwriting its own workflow.
4. **Documentation:** updated Android build notes and recorded exactly what was reverified versus what still requires GitHub Actions or a real deployment.

## Verified in this environment

- Backend: 93 tests passed, 0 failed (Node 22.16.0 with `--experimental-strip-types`; CI target is Node 22.18.0).
- Frontend syntax: `app.js` and `theme.js` pass `node --check`.
- Local HTTP smoke: `/api/health` returned 200 and `/` returned 200.
- Required storage validation module exists at the exact expected path.
- ZIP integrity and top-level layout are checked after packaging.

## Not yet verified

- Android Gradle build after the import correction; GitHub Actions must confirm this.
- Docker build; Docker was unavailable in the packaging environment.
- Android physical-device QA, iOS/macOS/Windows native builds, PostgreSQL migration, live payment/AI providers, and production deployment.

This is a corrected source package, not a guarantee of a zero-defect production release. The import workflow must still be run against this exact archive, and the GitHub build results must pass.
