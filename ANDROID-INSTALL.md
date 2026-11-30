# Android TV preview — 0.1.0

Built November 29, 2026 for initial sideload testing on Sony BRAVIA Android TV OS 12. App ID: `com.tikicow.resorttv`. Minimum OS declaration: Android 9; other TVs are not yet runtime-qualified. Android System WebView 111+ is required; an older provider shows an update message.

## Install

Installer on this computer: `C:\CodexWork\resort-tv-builds\resort-tv-0.1.0-preview.apk` (11,226,279 bytes).

Copy the APK to a USB drive, open it with a TV file manager, allow that file manager to install unknown apps when Android prompts, then install. Launch **TikiCow Resort TV** from the TV apps screen. Availability of USB APK opening depends on the installed file manager.

Alternatively, with Android debugging enabled and the TV connected/authorized in adb:

```powershell
C:\CodexWork\android-toolchain\sdk\platform-tools\adb.exe install -r C:\CodexWork\resort-tv-builds\resort-tv-0.1.0-preview.apk
```

No computer, Node server, Raspberry Pi, or hosted UI is needed after installation. Internet is needed for current park feeds, Channel 4, remote photos and music. The original illustration and UI are bundled. Cached readings are marked stale when refresh fails. This is not a fully offline music/video package.

## Controls and customization

D-pad navigates, OK activates. Back closes a settings category/dialog, returns from Channel 4, or exits from the main resort screen. Home pauses playback. Native Channel 4 has a persistent Back to resort button. Touch and mouse use the same visible buttons. Customize assets includes Music & playlist; defaults, artwork, text, photos and music remain replaceable. File import/export requires an Android document provider; image URLs work without one.

## Verification and limits

- Gradle assembleDebug, testDebugUnitTest and lintDebug passed.
- 4 Java normalizer tests passed; existing 8 Node tests passed; app.js syntax passed.
- APK v2 signature verified; TV launcher entry and optional touchscreen verified with aapt.
- Lint: 0 errors, 9 warnings (newer dependencies, landscape orientation, required JavaScript, backup configuration, banner placement, Android 16 orientation guidance). Dependencies are pinned; warnings are not hidden.
- No Android device was connected. No emulator or physical-TV runtime test was performed. Remote focus, first launch offline, audio lifecycle, document picker, stream playback, overscan and long-duration operation remain acceptance checks on the TV.
- Debug-signed preview, not a production/store release. Standard debug signing key is local at `%USERPROFILE%\.android\debug.keystore`, excluded from source backup. A production key and distribution asset-rights review are still required before commercial distribution. Existing attribution does not itself grant rights to every photo/brand asset.

SHA-256: `75f3947c6d3e7039739cd615b718dd3c12be94a39083e1b35870ab1a649fbace`

## Rebuild

Use JDK 17 and Android SDK platform 35/build-tools 35.0.0. Set JAVA_HOME and ANDROID_HOME, or create gitignored android/local.properties with sdk.dir. From android run:

```powershell
.\gradlew.bat assembleDebug testDebugUnitTest lintDebug
```

Gradle wrapper pins 8.11.1, AGP 8.9.2. Assets are bundled directly from ../public, with Java park fetching/cache and Media3 HLS playback. SDK tools and build outputs stay outside Git. The Android SDK license was accepted with the owner's explicit approval for this build.
