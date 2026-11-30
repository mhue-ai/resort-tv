# Bundled background music — 2026-11-29

Eight original, unmodified MP3 recordings by Kevin MacLeod (incompetech.com) are shipped in public/music and inside Android APK assets/music. See public/music/CREDITS.txt for attribution, individual track/source/license URLs in manifest.json, and the included CC BY 4.0 legal text. Runtime gain is adjustable; no recordings were edited. Attribution remains beside Powered by ThemeParks.wiki for the current track. Music remains replaceable; custom online playlists still require internet.

Added Easy Lemon (USUAN1200076), Bossa Antigua (USUAN1700069), Local Forecast - Slower (USUAN1300011), and Beachfront Celebration (USUAN1200022). These were selected from the composer's descriptions for relaxed resort, lounge, and island atmosphere, not represented as Disney compositions. Existing Enchanted Journey, Enchanted Valley, Cattails and Carefree are included too. Individual official track pages list CC BY 4.0; the license permits redistribution and commercial use with attribution and the other license conditions.

Source backup includes the reusable music assets and manifest hashes. Restore/retrieve with `node scripts/bundle-music.mjs` from resort-tv. This script preserves already present downloads. The original four-track default playlist automatically upgrades to the eight local files while retaining volume; customized playlists are preserved. Known original remote track URLs resolve to their bundled copies during playback. Restore resort playlist resets to the bundled eight tracks.

Validation: 10 Node tests + 4 Java tests pass. Android lint passes with 0 errors and 9 existing warnings. APK signature verified. Each of the eight embedded MP3 entries was read directly from the APK and SHA-256 matched against the downloaded source; all three notice/manifest files were present. This verifies packaging, not listening or physical-TV playback. Sony hardware validation remains outstanding. Also fixed an Android rotation timer null access after playlist controls moved out of their desktop details element.

APK 0.1.1-preview, versionCode 2: 72,116,613 bytes. SHA-256 c208bbee157fe6c3a6bb9aca6573d97f4c953ff0cc46e74590f311bf407ac1dc.
