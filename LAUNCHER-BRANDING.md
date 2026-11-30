# Launcher artwork — 2026-11-29

Android banner and icon now use the existing owner-approved tiki-cow-b2 cow-head lockup, unmodified. Source: tikicow-content/assets/brand/station-art/logos/tiki-cow-b2/logo-600.png. Approval/provenance: station-art/README.md and manifest.json in that repository. The selected asset was inspected alongside the approved tiki-cow-a alternative. Source art remains untouched in the content repository.

The Android layer-list displays the transparent mark on its original dark-ink color #2b2a33. The banner uses 16:9 proportions and padded, centered artwork without cropping; the square launcher icon uses the same mark. Replace drawable-nodpi/tiki_cow_mark.png or the two drawable XML compositions to rebrand the launcher. No newly generated logo or external imagery is used. The existing mark retains its NETWORK lettering; the launcher app label identifies the app as Tiki Cow Island Resort.

Default in-app name and Android launcher label: Tiki Cow Island Resort. The placeholder monogram is TC. Existing saved EVERAFTER names migrate on load; other custom names, logos, colors, music and preferences are retained. In-app branding remains editable in Customize assets.

Version 0.1.3-preview, versionCode 4. Build, JS syntax, Android lint and APK signature verified; launcher label/resources checked with aapt. Physical launcher rendering remains to be confirmed on the Sony TV.

Cleanup: removed only C:/CodexWork/tikicow-release-20261027/resort-tv/android/app/src/main/res/drawable/tv_banner.png (2,670 bytes), the assistant-created superseded plain text banner. Prior source remains in Git history; current XML composition and approved reusable artwork are retained.
