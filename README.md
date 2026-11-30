# Resort TV — local prototype

## Current behavior (2026-11-29)

Run node server.mjs, then open http://127.0.0.1:4173. Node 20+ is required; no package installation or build step. The server binds to loopback only. This is not an installable PWA or native TV package.

The welcome screen and selected parks rotate automatically. Channel 4 plays inside the app, suspends resort rotation/music and restores their previous state on Back. The main bar contains Welcome, Resort channel, Wait times, Your vacation, Watch Tiki Cow TV, Select your park and Customize assets. No Play/Pause channel button is present. Automatically cycle screens can be disabled in Customize assets > Type & proportions; reduced animation is separate.

Arrows navigate TV controls, Enter activates, and Back/Escape goes up one level. Tab remains native. Multiline editors retain cursor keys; Back leaves the field before navigating. Pointer/touch wakes controls; the Channel 4 exit stays visible. Keyboard interaction holds auto-rotation. Browser fullscreen can fall back to a full-window presentation.

Select your park and Customize assets use large paged panels. Settings are stored locally and exportable as JSON. Select 1–12 parks from the provider directory. Times use each park's time zone. Missing/stale data is labeled. Artwork maps by park ID and can be replaced; unsupported default artwork uses the local illustration. Remote photos/music require network access. No analytics, account, billing or subscription integration is present.

Validation: node --test tests.mjs channel-relay.test.mjs park-catalog.test.mjs. The package test command runs the same suites when npm is available. The current host has node but npm is not on PATH.

**Release status:** Local preview only. See [DISTRIBUTION-AUDIT.md](DISTRIBUTION-AUDIT.md) for confirmed fixes, measured layouts, untested hardware and release blockers. Default Disney CDN images are reference assets without a recorded distribution license. Retain the Commons/music attribution records and HLS.js license. Source backup here does not constitute a store-ready build.

## Historical implementation notes

The sections below record earlier iterations. Current controls and release status above take precedence.

## Resort broadcast skin update — 2026-11-29
Welcome now uses a full-width resort photograph beneath a blue personalized greeting band, a muted red brand ribbon and cream navigation. The classic channel uses individual park photographs, a translucent blue schedule panel, large serif park titles, next showtimes and a three-attraction wait strip. All photography is replaceable in Personalize > Channel scenery; a welcome image override/upload takes precedence. Clearing a scene selects the original local SVG. Existing version-1 themes merge new fields without resetting customizations.

New semantic color tokens: ribbon, welcomeBand, navSurface, navInk, panel. All are exposed in the editor and exported with artwork URLs. Slow 42-second reversible camera drift and 1.8-second image fades respect both the OS reduced-motion setting and the editor checkbox. Rotation and live polling remain independent of the image animation.

Default photographs are remote Disney promotional assets referenced from the official Riviera Resort and park pages (https://disneyworld.disney.go.com/resorts/riviera-resort/ and /destinations/{magic-kingdom,epcot,hollywood-studios,animal-kingdom}/). Exact URLs are in public/theme.json. These are replaceable reference assets, not bundled original artwork or a license grant; the original scene.svg remains available offline. This prototype is not affiliated with Disney. No images were downloaded or copied to the workspace.

## Music and automatic loop — 2026-11-29
The welcome screen and four parks cycle automatically on load at the configured interval (default 18 seconds). Manual navigation pauses screen rotation; Play channel resumes. Editors temporarily suspend rotation. The vacation screen remains manually available.

An independent audio element plays the replaceable music.tracks array in order and repeats after the last track. Music continues across screen changes. Enable music, Pause, Next track, volume, credits and a JSON playlist editor are below the TV; a second music toggle is in the TV footer for full-screen use. Browser autoplay restrictions may require clicking Enable music once per load. Failed loads skip tracks with a bounded retry through the playlist. Music uses remote files and requires network access. No audio files were copied or downloaded. Theme export/import includes the saved playlist, volume and credit links; save playlist edits before exporting.

Source found in the existing content repository: media/library/music-incompetech.yml. Selected by catalog mood/instrumentation, then verified as playable in browser: Enchanted Journey (harp/fantasy), Enchanted Valley (light fantasy ensemble), Cattails (relaxed acoustic), Carefree (bright ukulele/marimba). These are original Kevin MacLeod compositions chosen for the atmosphere, not Disney recordings. All four are licensed CC BY 4.0, https://creativecommons.org/licenses/by/4.0/; source and individual attribution links are retained in public/theme.json and displayed in Music credits & playlist. Playback volume is reduced; source recordings are unedited.

## Fullscreen channel controls and Channel 4 — 2026-11-29
Entering fullscreen resumes screen rotation and attempts music playback from the user gesture. Navigation, footer controls and park selectors hide after 3.5 seconds without pointer activity. Pointer movement/touch restores them; keyboard interaction keeps controls available. Escape/Exit restores the normal preview. A full-window fallback is used if the browser rejects native fullscreen. Hiding controls does not stop the audio element or rotation timer.

The bottom navigation contains a prominent Watch Tiki Cow TV / CHANNEL 4 button targeting https://www.tikicow.com/live/program/index.m3u8 in a new tab, without the website TV frame. The channel mapping was read from the existing services/www/site/tv.js. The public URL returned HTTP 200 and an HLS master playlist declaring 1920x1080 video and audio. Direct HLS handling depends on the browser/player; this button links to the feed rather than embedding an HLS player.

## Embedded Channel 4 and assets shortcut — 2026-11-29
Watch Tiki Cow TV now opens a live video overlay inside the app, not another tab. The player uses the existing HLS.js 1.7.3 vendor build from Tiki Cow (619,692 bytes), with its license retained at public/hls-LICENSE.txt. Native HLS is the fallback. The loopback /api/channel4 relay restricts all requests and redirects to https://www.tikicow.com/live/program/, rewrites playlist references, and streams media without saving videos. It is not a general URL proxy.

Entering Channel 4 suspends screen rotation and pauses the resort soundtrack. Back to resort channel destroys the stream player, clears the video source, restores the previous scene/rotation state and resumes music only if it was enabled before. Player includes pause/play, mute, fullscreen and error/retry controls. Customize assets is now a bottom-bar button alongside Watch Tiki Cow TV and opens the existing theme editor.

## Worldwide parks, quick selector and park photos — 2026-11-29
Select your park is now a bottom-bar button. It switches immediately among selected parks; Add or remove parks opens the searchable provider directory. Choose 1–12 parks per rotation in Customize assets. Defaults remain the original four WDW parks. Selections and per-park photo URL overrides are saved/exported in themes. The provider directory currently contains 199 entries, including US and international Disney destinations, Universal and Six Flags; a listing is not a guarantee of live waits or hours every day.

The server caches the directory for one day and entity time zones for the process lifetime. Requests fetch only selected parks; existing 60-second per-feed caches remain. Unknown IDs and selections over 12 are rejected. The browser ignores responses for superseded selections. Park clocks, showtimes, dates and schedules use each park's IANA time zone; failed time-zone lookup is explicitly labeled and uses UTC for new parks. Sidebar shows groups of four selected parks to fit the TV frame. Countdown retains its original Eastern calendar behavior.

Artwork maps by park UUID, never by list position or ambiguous park name. Existing WDW photo settings remain in effect. Additional photo records and source/creator/license links are in public/park-photos.json (19 records). New default images come from Wikimedia Commons, with CC BY, CC BY-SA, CC0 or public-domain metadata. On-screen attribution links to the source record, with license and display-cropping information. Retain the individual licenses, including ShareAlike obligations for any adapted images; this is not blanket clearance of depicted trademarks or property. Photos can be historical. New parks without a default use the replaceable shared scene. No photos were downloaded; remote availability is required. Override each selected park under Photos for selected parks.

## TV and touch controls — 2026-11-29
Channel 4 keeps Back to resort and Controls visible even when playback controls fade. Tap the video or select Controls to reveal playback actions. Keyboard arrows move focus spatially; Enter activates a focused control. When controls are hidden, the first arrow/OK reveals them. Back/Escape closes an open dialog first, otherwise returns from Channel 4, otherwise exits fullscreen. Browsers may also exit native fullscreen when Escape is pressed.

Primary navigation and player controls have at least 48px touch targets and a prominent focus outline. Pointer controls fade after five seconds; keyboard navigation keeps controls visible. Interaction delays scene rotation for 15 seconds, and dialogs/text editing suspend rotation. Channel playback still pauses the resort soundtrack and restores its prior state on return. All artwork and branding remain replaceable.

## Paged TV settings — 2026-11-29
Select your park and Customize assets now occupy 94% of the viewport (98% on small screens). Selected parks use large cards with paged navigation. Customization opens a category tile menu; fields are paged in groups of four, or two on small screens. The park catalog offers All, Selected, Disney, Universal and Six Flags filters plus search, four results per page and dedicated Previous/Next controls. Save remains available across categories and preserves fields on other pages. Back returns to categories before closing the editor. Keyboard Up/Down moves between single-line fields; Enter toggles park checkboxes. Text entry and native file/color pickers still use the browser or device input UI. Small or heavily zoomed layouts retain section overflow as an accessibility fallback.

Android TV preview: see [ANDROID-INSTALL.md](ANDROID-INSTALL.md) for the sideloadable APK, build commands, controls and test limits. The Android application bundles this UI and uses native on-device park fetching and HLS playback.
