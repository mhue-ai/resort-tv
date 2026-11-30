# Standalone Sony Android TV build target

Confirmed by owner: Sony BRAVIA 4K VH21, Android TV OS 12 (2026-11-29).

## Delivery contract

- Sideloaded signed APK; no Play Store dependency and no root requirement.
- First supported/test target: Android TV OS 12. Additional Sony Android TV/Google TV models qualify by tested OS, WebView/player capabilities and remote behavior, not model-name matching.
- Bundle local UI, illustration, theme defaults, notices and any approved offline media in the APK. Store personalization in app-private storage. No computer, Pi, local Node process or LAN backend at runtime.
- Internet remains necessary for live parks, Channel 4 and remote user-supplied media. Current music/Disney photos are remote URLs, not offline bundled content; replace or package only cleared assets. Offline mode must use local artwork and mark cached information stale.

## Implementation boundary

The existing preview has three Node endpoints: /api/catalog, /api/parks and /api/channel4. A wrapper that merely loads localhost:4173 would violate the delivery contract. Move catalog/park retrieval, normalization, caching and timeouts into an on-device data layer; use direct HTTPS live playback with native Android media handling. Reuse the web design/assets where appropriate, served from packaged assets through a restricted local asset origin rather than a public website or an exposed network server. No arbitrary JavaScript bridge or credential-bearing remote content.

Implement leanback launcher entry, no touchscreen requirement, native Back/Home lifecycle, remote D-pad/OK/media keys, audio focus, sleep/resume, player teardown, native file selection where available and TV-safe credits. Preserve theme import/export and the current data validation behavior. Pairing to a phone editor is optional future work, not a runtime prerequisite.

## Build and qualification

Android 12 is the first runtime test version; do not confuse it with compile/target SDK settings. Choose current supported SDK/plugin versions during build setup. Do not advertise compatibility with every Sony Android TV before testing. Preserve the release signing key securely outside source control so future sideloaded updates can retain app data.

Required checks: fully disconnected welcome launch; online data and stale/offline fallback; remote-only traversal of all screens; playback and captions as available; Home/sleep/resume audio; settings persistence across relaunch/update; 720p/1080p/4K and overscan; long-running playback and bounded memory. Install first on the owner's OS 12 TV after APK verification.

Build environment discovery: java, gradle and adb were not found on PATH; no Android SDK/Studio/JDK was found at the standard locations checked, and ANDROID_HOME/ANDROID_SDK_ROOT/JAVA_HOME are unset. Build toolchain setup is still required. No SDK was installed, licenses accepted, signing key generated, APK built or TV connection attempted in this preparation step.

Reference: https://developer.android.com/training/tv/get-started/create

## Implemented preview, 2026-11-29

The earlier environment-discovery note above is historical. Toolchain installation and license acceptance are now complete. A signed debug preview APK has been built. See ANDROID-INSTALL.md for architecture, reproducible build, signature hash, installation and exact verification limits. Physical Sony qualification remains outstanding.

2026-11-29 music update: Default soundtrack is now bundled offline (eight tracks). This supersedes the earlier remote-only music description. See MUSIC-BUNDLE.md and ANDROID-INSTALL.md.
