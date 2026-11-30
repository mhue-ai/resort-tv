# Distribution and interaction audit

Date: 2026-11-29
Scope: existing local resort-tv browser prototype. Verdict: improved local preview; NOT qualified for public cross-platform distribution. No deployment, store submission, purchase flow or native package was performed.

## Changes made during audit

- Kept arrow-key editing native in multiline text and selects; Back leaves the editor field before navigating away. Single-line Up/Down supports spatial navigation. File/color inputs retain native activation.
- Restricted custom navigation to the active TV/dialog so it does not hijack the surrounding music editor or browser page controls.
- Corrected short landscape category pagination (640x360 showed overlapping tiles). Categories now fit in two large tiles at this height; normal TV screens show six.
- Replaced tiny interactive park dots with noninteractive position indicators. The large Select your park button remains the park-switch control. Enlarged footer, wait-picker and retry targets.
- Kept underlying resort controls hidden while Channel 4 is active, including fullscreen CSS precedence.
- Restored settings focus on close, preserved visible page focus after paging/resizing, and corrected the information-sidebar slider label association.
- Added Automatically cycle screens in Type & proportions. This is a persistent accessibility setting, not a restored Play/Pause channel button. Keyboard interaction with TV controls holds the slideshow; pointer interaction allows it to resume. Reduced animation remains a separate setting.
- Filtered cached park snapshots to the saved selection on startup, preventing removed parks from appearing while the new request is pending. Guarded late video-play errors against an obsolete channel session.
- Added the music toggle pressed state and multiline focus outlines. Updated the package test command to include all three existing suites.

## Observed validation

| Check | Result and limit |
|---|---|
| Main picker/menu at 390x844, 640x360, 1280x720, 1920x1080 | No measured container overflow; size overrides reset afterward. This emulates dimensions, not hardware touch or TV rendering. |
| All ten customization categories at normal preview size | Each section clientHeight = scrollHeight = 484px. Labels inspected; missing sidebar association fixed. Long JSON still scrolls within its editor. |
| Directional and keyboard controls | Arrow navigation, checkbox Enter toggle, paging focus, Back to categories, text editing and return focus exercised. Native Tab remains available. |
| Mouse / pointer | Click selection, modal entry/exit, filters, category paging and playback controls exercised. Pointer remotes are expected to emit these events but no physical pointer remote was tested. |
| Channel 4 | Live video played with audio soundtrack paused. Escape and visible Back stopped video and restored soundtrack. Repeated entry/exit exercised. Underlying navigation measured hidden. |
| Console | No errors returned during category traversal. This is not a long-running error-free guarantee. |
| Syntax and tests | app.js and server.mjs syntax passed. All 8 Node tests passed via node --test tests.mjs channel-relay.test.mjs park-catalog.test.mjs. npm itself is not on this shell PATH; npm test could not run here. |
| Default palette contrast | cream/navy 13.12:1; muted/navy 7.31:1; gold/navy 8.70:1; navInk/navSurface 9.32:1; cream/panel 9.60:1; cream/welcomeBand 7.55:1. Solid-color calculations only; not proof for text over photographs or arbitrary user skins. |
| Accessibility | DOM labels/focus/target checks performed. No axe scan, NVDA/VoiceOver session, formal WCAG certification or actual 200% browser zoom test. 640x360 is a reduced-viewport stress test only. |

## Release blockers and required follow-up

1. **Asset clearance and notices.** The five default WDW/resort photographs in public/theme.json still reference Disney promotional CDN assets. No redistribution license is recorded in this project. Replace them with owned/cleared artwork or obtain documented permission before distribution. User ownership of Tiki Cow does not clear third-party assets within a feed. Verify the feed content inventory separately. Commons records include 19 source/artist/license records; review each intended shipped version and retained attribution, including applicable ShareAlike obligations. Kevin MacLeod track metadata records CC BY 4.0; retain accessible title/artist/source/license credits in every platform version. Current fullscreen credits and external-link behavior need a dedicated TV-safe credits surface. This audit is not legal clearance.
2. **Platform builds.** There is no Roku package, Android application, app signing, launcher integration, lifecycle handling, secure update path or store certification evidence. The current Node service binds to loopback; the site cannot simply be copied onto a standalone TV and expected to work. Roku requires a platform implementation; Android TV needs a supported app/player integration and native Back/Home behavior. Do not label this as a native TV release.
3. **Real device and playback QA.** Test Sony/Google TV remotes, Roku D-pads, pointer remotes, touchscreens, Safari/iOS native HLS, Android Chrome, desktop engines and low-memory Pi hardware. Include long playback, reconnect, offline launch, sleep/wake, Home/resume, audio focus, overscan, 4K scaling and sustained resource use. No caption selection UI exists; inspect caption/audio tracks and implement platform requirements for the actual content. No caption support claim is made.
4. **Production service and data terms.** The existing loopback service is a personal preview, not a hardened public backend. Before scale: HTTPS, upstream request coalescing across overlapping park selections, rate limits/backoff, bounded caches, operational monitoring, deployment rollback and privacy disclosures. ThemeParks.wiki currently allows commercial end-user display but restricts redistribution as data. Confirm the final architecture and attribution against the current terms; do not expose this local /api/parks relay as a public resale API.
5. **TV-native authoring.** URL/JSON entry, file uploads, font stacks and browser-native color/date pickers remain advanced browser controls. D-pad traversal alone does not make these good ten-foot authoring experiences. For production, provide a paired phone/web editor or native keyboard/pickers and a TV-safe credits/help screen. Long wait lists and very small/zoomed viewports retain scrolling rather than hiding content. Some broadcast secondary type is too small for a ten-foot viewing guarantee; validate physically and simplify content density for the final TV skin.
6. **Accessibility, packaging and commercial operations.** Run assistive-technology and automated accessibility audits, test all release skins for contrast, and test text scaling and localization. Define minimum browser/OS versions for modern dialog, CSS container units/color-mix, structuredClone and AbortSignal.timeout. There is no installable offline/PWA bundle, account system, subscriptions, entitlement enforcement, purchase restoration or store data-safety submission. Maintain HLS.js notices and an SBOM/dependency review; the vendor build was not independently security-certified in this audit.

## Authoritative references checked

- Android TV quality: https://developer.android.com/docs/quality-guidelines/tv-app-quality — five-way navigation, controller behavior, screen layout and release criteria.
- Android controller behavior: https://developer.android.com/training/tv/get-started/controllers — native Back/Home expectations.
- Roku certification: https://developer.roku.com/dev/docs/certification — Back behavior, playback/caption requirements and certification testing.
- Roku platform: https://developer.roku.com/develop — platform application implementation.
- ThemeParks.wiki API terms: https://www.themeparks.wiki/terms — commercial display and redistribution restrictions.
- Incompetech FAQ: https://downloads.incompetech.com/music/royalty-free/faq.html — attribution form; individual track records remain in theme.json.

## Preservation

No repository copies, media downloads, temporary exports or disposable validation replicas were created. Existing reusable sources and licenses remain intact. C: free space during audit: 51,586,326,528 bytes. No cleanup candidates created. Audit files remain beside the prototype; this directory is not a native platform release repository.
