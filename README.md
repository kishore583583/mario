# V69 • Birthy Games

Canonical GitHub repository [kishore583583/mario](https://github.com/kishore583583/mario). Use main for new branches and V69 for the release snapshot. No Vercel migration is implied by this import.

Published [dashboard](https://birthy-mario-adventure.qysnsx888b.chatgpt.site/) on Sites. Source commit 7761ab3a9cceec79560bef9d24b307d9bcee9826. GitHub has separate ancestry. All 289 source files are listed in SHA256SUMS.txt. See governance/RELEASE_RECORD.json for release IDs, previous versions and pending checks.

ChatGPT • 2026-12-31 UTC • V69 drop-in multiplayer and small hops published. 240 automated tests passed on Node 24. Physical device checks pending. V70 is reserved for the next feature release.

## Local setup

From the repository root, use Node 24 and Python 3. No package installation or build is needed.

    python3 governance/verify.py
    npm test
    npm start

Open http://127.0.0.1:4173/ or /games/volt/index.html?v=69. Serve only dist. Read AGENTS.md and HANDSHAKE.md before editing. The verifier checks the unchanged V69 baseline. Keep test results separate from device validation.

## Shared assets and behavior

Keep dist intact. Standalone games use direct entry pages in addition to hub.js. Night Surge uses games/animal-run for Three.js and camera tracking, games/ridge for coaching, coins and tree art, games/fx for effects and games/play-controls.js for input. Preserve licenses and external loading paths. Check network-dependent motion models with a real device. Generated originals outside Git, account sessions, agent tools and hosting credentials are not included.

Night Surge has four stages, solo and two-player shared camera, normal speed across pits and a 20 m team reset. Ridge Rush has its own split-screen mode. Verify touch, couch, standing and solo face options, permission denial, sound, pause, stage transitions and landscape mirroring. Refresh changed module query versions consistently from the dashboard through imports.

Use AirPlay → Enable P1 hand cursor to opt in. The tab remembers the choice until Hand off. The dashboard, Prism Strike, Alpine Wake, Ridge Rush, Night Surge, Powder Lines and Animal Run share remote.js. Test front camera hand selection, scroll, pause and resume on iOS. In Prism Strike each player raises one hand. P1 stands on the left.

Prism Strike uses swing.js for grip and angular motion, audio.js for Web Audio effects and sparks.js for the shared Night Surge Effekseer renderer. Swipe or tilt and swing to slice. Tap or push toward the camera to pierce. Verify outputs on both sides of a mirrored display.

Neon Barrage uses games/volt, the shared front camera and Prism Strike spark adapter. Select a starting weapon, hold and drag to fire, tap the weapon to cycle. With hand tracking aim to fire, close and release to swap, or hold P1 fist to pause. Test both players independently across Neon Mile and Core Station.
