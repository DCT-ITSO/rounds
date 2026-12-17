# Android build

The repository contains a Capacitor wrapper for `com.rounds.campusit`. A school release and physical device verification are pending.

## GitHub Actions (preferred)

The [APK workflow](../.github/workflows/android-debug.yml) runs on relevant changes to main. It can also be started under Actions → Build Rounds Android APK → Run workflow. No local Android Studio, Java, Android SDK or USB debugging is required for this route.

1. Check that the repository variables `ROUNDS_SUPABASE_URL` and `ROUNDS_SUPABASE_PUBLISHABLE_KEY` used by Pages are available to the Android job. Never use a secret or service-role key.
2. Open a successful run for the intended commit. Download the Rounds-debug artifact within seven days, extract the ZIP and open `app-debug.apk` on the test phone. If prompted, allow installation from the file manager temporarily and turn that permission off afterward.
3. Check sign-in, room layout and session recovery after restart. **This build uses the same backend as Pages.** Opening Check room can claim a real check. Use designated test records for any changes.

Each fresh runner can generate a different debug signing key. Android may block an in-place update. Preserve any unsaved work before uninstalling an older test build, which clears local data. Use only on authorized test phones.

## A2 phone checks

1. Launch from the phone's home screen. Check the three-bar Rounds mark on the launcher and cold-start splash. Look for clipping or a second splash.
2. Try light and dark device themes. Check that status icons and navigation buttons remain legible. Rotate the phone and confirm the header and bottom tabs clear the camera cutout and system bars.
3. Open Room rounds and focus Search. Check that the keyboard leaves the field visible. Try Back to hide the keyboard. Open the More menu and use Back again to dismiss it.
4. Select **Open issues**. Back should return to today's rounds, then Overview, then background the app. Reopen Rounds and verify the session.
5. As admin, open Add one class without entering data. Back should dismiss an expanded room picker before closing the form. Avoid saving or claiming live records.

## Optional local Windows build

1. Complete [installation](INSTALLATION.md). Use a test backend for isolated checks.
2. Install Android Studio and the SDK platform specified in [variables.gradle](../android/variables.gradle) (currently 36). Configure the Android SDK location and a compatible Gradle JDK.
3. On Windows, verify `java -version` and `adb devices` in the build shell. Run `npm run android:debug` from the repository root. The shared browser build writes Android assets to `mobile/www`, then Capacitor syncs them and Gradle builds the APK.
4. Find `android/app/build/outputs/apk/debug/app-debug.apk`. Install on an authorized test phone and verify login, navigation, camera and restart.
5. After web code changes, rebuild the APK. A Pages deployment does not update bundled Android assets.

## Release procedure to validate in G2

Choose the distribution channel with school IT. Keep the application ID stable, increment the version code and build a signed release using school-controlled signing material. Record the commit, version, signing certificate fingerprint and artifact checksum. Verify an upgrade over the previous signed release. Store private keys and passwords outside Git.

See [Firebase setup](FIREBASE_SETUP.md) and [turnover](TURNOVER_CHECKLIST.md).
