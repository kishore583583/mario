# Independently loadable arcade game packages
The public arcade is one gateway. Each title is a separate, self-contained ES module with its own gameplay, renderer, lightweight assets and tests. The only common runtime here is the shared Cannon-es v0.20.0 physics library (MIT license in common/CANNON-LICENSE.txt) and small canvas utilities. The host owns camera permission, player identity, MediaPipe landmarks, all gesture recognition, tutorials, accessibility controls, sound and lifecycle.

## Contract
A registered title exports createGame(roster, fx) with local instances of matched players. It returns step(dt, normalizedInputs), action(playerId, actionName), draw(context,width,height,art), status(). The optional loadArt() loads only that game's art. Normalized continuous input is {active, direction, brake}; discrete action is primary, secondary or special. No camera access is permitted in individual packages. All packages are loaded through dynamic import in hub.js, only when the user presses Play. Camera missing/stale input becomes inactive. The dashboard remains the public entry point and owns game completion/pause and player IDs.

- kart/: forward-view auto-racing with steering, turbo and physics bodies; stars and hazards; computer rivals fill vacant starting slots.
- bowling/: real physics ball/pin collision; three short frames per player, two rolls per frame, pin-count scoring rather than ten-frame league scoring.
- soccer/: 60-second goal-shooting challenge, simultaneous independent aim and shots, goalkeeper and score; not a full football match.
- common/: versioned utilities and physics vendor. Shared control engine stays in dist/universal-gestures.js and dist/tracking.js.

This layout can be extracted into independent repositories or CI/CD deployment targets: keep the input contract versioned, import game entry URLs from one manifest, and publish only updated game assets. At present one Site Git repository holds these packages atomically so deployment does not break cross-game imports. No duplicate camera instances and no separate user-facing URLs. Existing adventure assets still load when the main dashboard initializes, a future opportunity for further splitting.

- fox/: independent orthographic 3D environmental puzzle, seven worlds, three animal characters, pinch zoom/pan, draggable bridges/lift, halo-alignment puzzles and nine real view-dependent optical joins. Uses standalone local touch/keyboard/gamepad controls (no camera). Original procedural polygon artwork; no third-party assets or runtime dependencies. See fox/README.md.
