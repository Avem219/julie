# Julie Android app

Julie Android is a native Kotlin/Jetpack Compose Android shell around the complete responsive Julie web client. It lets a user select and persist the Julie server URL, opens the existing web application in Android WebView, retains first-party session cookies, supports Android back navigation, and restricts release builds to HTTPS.

## Build requirements

- Android Studio with JDK 17
- Android SDK Platform 35 and Build Tools installed
- Gradle 8.9 (the project uses Android Gradle Plugin 8.7.3)
- Internet access on the build machine for first-time dependency resolution

Open this directory (`ANDROID/JulieAndroid`) in Android Studio and sync Gradle. The Gradle wrapper scripts/JAR are not included; use Android Studio's configured Gradle or install Gradle 8.9 and run `gradle assembleDebug` from this directory.

## Run

1. Start the Julie backend and web client using the instructions in `BACKEND/README.md`.
2. Install/run the debug build in an Android emulator. Its default URL `http://10.0.2.2:3000` points to the host computer's port 3000.
3. For a physical Android device, enter the server's reachable LAN URL while on a trusted development network.
4. For a release build, enter a deployed HTTPS Julie URL. Release builds reject HTTP and disable cleartext traffic.

## Security notes

- Debug builds allow HTTP for local development only.
- Release builds require HTTPS; the WebView blocks navigation away from the configured origin and disables file/content access and mixed content.
- Do not expose a development server directly to the public internet.
- Production deployment still requires HTTPS termination, persistent storage, secrets, backups, and real device testing.

## Verification status

The Android project source is included. The explicit import of the internal Compose `weight` implementation was removed: `Modifier.weight()` is used from the `ColumnScope` in which the WebView is declared, as required by Jetpack Compose scope safety. The corrected Kotlin source has not yet completed a fresh GitHub Actions build or physical-device test.

The repository CI workflow builds a debug APK on GitHub Actions. The project pins Android Gradle Plugin 8.7.3, Kotlin 2.0.21, Gradle 8.9, JDK 17, and compile SDK 35.
