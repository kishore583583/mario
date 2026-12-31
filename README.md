# V65 • Birthy Games

Canonical GitHub repository [kishore583583/mario](https://github.com/kishore583583/mario). Use main for new branches and V65 for the release snapshot. No Vercel migration is implied by this import.

Published [dashboard](https://birthy-mario-adventure.qysnsx888b.chatgpt.site/) on Sites. Source commit 429cf60da5ebed5759b0afd4c8aa55d1045a7f10. GitHub has separate ancestry. All 264 source files are listed in SHA256SUMS.txt. See governance/RELEASE_RECORD.json for release IDs, previous versions and pending checks.

ChatGPT • 2026-12-31 UTC • V65 Alpine Wake and library published. 202 automated tests passed on Node 24. Physical device checks pending. V66 is reserved for the next feature release.

## Local setup

From the repository root, use Node 24 and Python 3. No package installation or build is needed.

    python3 governance/verify.py
    npm test
    npm start

Open http://127.0.0.1:4173/ or /games/wake/index.html?v=65. Serve only dist. Read AGENTS.md and HANDSHAKE.md before editing. The verifier checks the unchanged V65 baseline. Keep test results separate from device validation.

## Shared assets and behavior

Keep dist intact. Standalone games use direct entry pages in addition to hub.js. Night Surge uses games/animal-run for Three.js and camera tracking, games/ridge for coaching, coins and tree art, games/fx for effects and games/play-controls.js for input. Preserve licenses and external loading paths. Check network-dependent motion models with a real device. Generated originals outside Git, account sessions, agent tools and hosting credentials are not included.

Night Surge has four stages, solo and two-player shared camera, normal speed across pits and a 20 m team reset. Ridge Rush has its own split-screen mode. Verify touch, couch, standing and solo face options, permission denial, sound, pause, stage transitions and landscape mirroring. Refresh changed module query versions consistently from the dashboard through imports.
