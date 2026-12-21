# Import guide — corrected Julie source package

## Exact archive name

`Julie_Corrected_Source_Package_2026-12-21.zip`

## Before running the repository workflow

1. Keep the existing `.github/workflows/julie-release.yml` in the repository. The source ZIP intentionally does not include `.github/workflows/`, so the workflow currently running cannot overwrite itself.
2. Upload this ZIP to the repository root (the same level as the existing `.github/` directory), not inside `julie/`, `BACKEND/`, or another folder.
3. Commit the ZIP upload.
4. Open **Actions → Julie - Import, Verify and Commit → Run workflow**.
5. In the `archive` input, enter the exact filename above, including capitalization and date.
6. Run the workflow and wait for every step to finish.

## What the repository workflow should verify

- ZIP integrity and safe paths.
- Root-level `BACKEND/`, `WEB/`, `ANDROID/`, and `SHARED/` directories.
- `BACKEND/src/lib/storage/upload-validation.ts` exists after extraction.
- All backend tests pass.
- Docker image builds.
- Android debug APK builds and is uploaded as a workflow artifact.
- Source is committed only after all required build steps pass.

## Important

Do not remove the `storage` source directory. `BACKEND/src/lib/storage/` contains application code; only runtime upload data should be excluded. If the workflow reports a missing file, first verify the selected archive filename and the extracted path rather than deleting tests or changing imports blindly.

A successful ZIP integrity check and passing backend tests do not guarantee that Android, Docker, or production deployment will succeed. Use the GitHub Actions results as the final build evidence.
