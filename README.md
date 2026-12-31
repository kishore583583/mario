# V64 • Birthy Games

Canonical GitHub repository [kishore583583/mario](https://github.com/kishore583583/mario). Use main for new branches and V64 for the release snapshot. No Vercel migration is implied by this import.

Published [dashboard](https://birthy-mario-adventure.qysnsx888b.chatgpt.site/) on Sites. Source commit 4af1d7a7444d4b83b15a9b115ae4afd96aa465d8. GitHub has separate ancestry. All 255 source files are listed in SHA256SUMS.txt. See governance/RELEASE_RECORD.json for release IDs, previous versions and pending checks.

ChatGPT • 2026-12-31 UTC • V64 source restored and 197 automated tests passed on Node 24. Physical device checks pending. V65 is reserved for the next feature release.

## Local setup

From the repository root, use Node 24 and Python 3. No package installation or build is needed.

    python3 governance/verify.py
    npm test
    npm start

Open http://127.0.0.1:4173/ or /games/surge/index.html?v=64. Serve only dist. Read AGENTS.md and HANDSHAKE.md before editing. The verifier checks the unchanged V64 baseline. Keep test results separate from device validation.

## Shared assets and behavior

Keep dist intact. Standalone games use direct entry pages in addition to hub.js. Night Surge uses games/animal-run for Three.js and camera tracking, games/ridge for coaching, coins and tree art, games/fx for effects and games/play-controls.js for input. Preserve licenses and external loading paths. Check network-dependent motion models with a real device. Generated originals outside Git, account sessions, agent tools and hosting credentials are not included.

Night Surge has four stages, solo and two-player shared camera, normal speed across pits and a 20 m team reset. Ridge Rush has its own split-screen mode. Verify touch, couch, standing and solo face options, permission denial, sound, pause, stage transitions and landscape mirroring. Refresh changed module query versions consistently from the dashboard through imports.
