# Birthy Mario Adventure — Version 13
**Complete editable game handoff for Gemini / Google AI Studio**

Published reference: https://birthy-mario-adventure.qysnsx888b.chatgpt.site

The `dist/` directory is an exact copy of the published Version 13 source and all deployed art. The top-level files in this archive are handoff aids, not changes to the published site. No build framework, npm dependencies, API keys, repository credentials, or hosting-account credentials are required or included.

## Start
1. Extract this ZIP.
2. From the folder containing package.json, run `npm start` with Node.js installed.
3. Open http://localhost:4173 in a desktop browser. Alternatively publish the entire **dist/** directory as one static site over HTTPS.
4. For iPhone/Apple TV use the HTTPS site directly in Safari, rotate to landscape, grant front-camera permission and use Screen Mirroring. Do not use a file:// URL or unsecured phone-to-computer LAN HTTP for camera.
5. Run `npm test` for the included repeatable synthetic gesture and identity tests.

## Source map
- `dist/index.html`: lobby, setup, settings, game screen and styles.
- `dist/game.js`: canvas renderer, level generation, collision and progression, avatar animation, touch/keyboard controls, camera lifecycle, MediaPipe inference, enrollment and gesture-to-game input.
- `dist/tracking.js`: pure multi-person matching and motion-gesture interpretation.
- `dist/lobby.css`: responsive landscape / phone / TV layout.
- `dist/manifest.webmanifest`: optional home-screen app information.
- `dist/assets/`: every deployed level backdrop, platform, character atlas, collectible, power, boss and creature needed by the game.
- `GEMINI_HANDOFF.md`: priority issue, improvement requirements and acceptance criteria.
- `tests/`: synthetic regression tests; these do not substitute for a real camera.
- `pending-art/`: optional, unintegrated M-cap walk atlas. The idle/jump/kick/crouch atlases were not updated; do not swap only the walk atlas unless intentionally completing the rest of the animation set.

## Runtime dependencies
Camera tracking dynamically loads MediaPipe Tasks Vision 0.10.21 (JavaScript module and matching WASM) from jsDelivr and the lite float16 Pose Landmarker model from Google cloud storage. Network access is required for initial model load. These external runtime dependencies are not embedded in the ZIP. Video processing is local; the game has no video upload, recording, account login or recognition database.

## Current status
Version 13 is published and the model initialization was successfully tested in a browser. The test browser has no physical camera, so live full-body detection, gesture accuracy and level progression on an iPhone were **not** verified. The owner reports motion capture is still not progressing properly. Repair that first. The exact failing phase/device interaction has not yet been confirmed. Read GEMINI_HANDOFF.md before modifying code.
