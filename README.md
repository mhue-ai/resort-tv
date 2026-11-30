# Tiki Cow Island Resort

A customizable resort information channel for Android TV and desktop preview: personalized welcome artwork, rotating park information, live wait times, an offline background soundtrack, and Tiki Cow Channel 4 playback.

## Install on Android TV

Download the APK from [Releases](https://github.com/mhue-ai/resort-tv/releases/tag/v0.1.3-preview). Copy it to a USB drive and open the APK using a TV file manager such as X-plore (Sony's USB media player does not display installers). Allow that file manager to install unknown apps if prompted. Install over an existing preview to retain settings, then launch **Tiki Cow Island Resort**.

The current APK is a debug-signed preview, not a store release. Android 9+ is declared; Android System WebView 111+ is required. Initial target: Sony BRAVIA running Android TV OS 12. The owner has launched an earlier preview on the TV; the latest launcher artwork and audio-focus correction still require device confirmation. Do not assume compatibility with every Sony model.

The UI, fallback illustration, launcher artwork and eight Kevin MacLeod music tracks are bundled. No computer or local server is needed after installation. Live park feeds, Channel 4 video, remote photos and custom remote music need internet.

## Desktop preview

Requires Node.js 20 or newer; no dependency installation is needed.

```sh
node server.mjs
```

Open http://127.0.0.1:4173. The server listens only on the local computer. Browsers may require selecting Enable music once. Arrows/Enter navigate controls; Back/Escape closes settings or returns from the video channel. Touch and mouse are supported.

## Customize

Use **Select your park** and **Customize assets** in the bottom bar. Choose up to 12 parks, replace photos, branding, text, colors and soundtrack, adjust rotation timing, and import/export the theme as JSON. Defaults are in `public/theme.json`. Launcher compositions are in `android/app/src/main/res/drawable`; the approved Tiki Cow mark is in `drawable-nodpi`. Custom preferences stay on the device.

## Build and test

```sh
node --test tests.mjs channel-relay.test.mjs park-catalog.test.mjs music-library.test.mjs
cd android
# JDK 17, SDK platform 35 and build-tools 35.0.0; set ANDROID_HOME or local.properties
./gradlew assembleDebug testDebugUnitTest lintDebug
```

On Windows use `gradlew.bat`. Build outputs, local SDK paths and signing keys are excluded from source. A developer building this elsewhere gets a different debug signing key; that APK cannot update the distributed preview in place unless signed with its original key.

## Assets and validation

- [Music sources, credits and license](public/music/CREDITS.txt), [asset hashes](public/music/manifest.json), [CC BY 4.0 text](public/music/CC-BY-4.0.txt). Original recordings are unmodified; retain attribution.
- [Park-photo source records](public/park-photos.json) and [HLS.js license](public/hls-LICENSE.txt).
- Default Disney image URLs are reference artwork, not bundled photographs or evidence of distribution clearance. This project is not affiliated with Disney, Universal or Six Flags.
- The source is a preview, not a commercially cleared or hardware-qualified release. See [distribution audit](DISTRIBUTION-AUDIT.md), [Android build/install notes](ANDROID-INSTALL.md), [music verification](MUSIC-BUNDLE.md), and [launcher provenance](LAUNCHER-BRANDING.md).

Latest checks: Android build and signature verification passed; Android lint reports 0 errors and 8 warnings. Data/music suites have 10 Node tests and 4 Java tests passing. All eight MP3s were verified inside the bundled-music APK. Physical-TV audio/lifecycle, focus, overscan and long-running playback remain acceptance checks. Earlier implementation notes are retained in [IMPLEMENTATION-HISTORY.md](IMPLEMENTATION-HISTORY.md); current behavior above takes precedence.
