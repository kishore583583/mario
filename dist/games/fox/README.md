# Fox & the Floating Gardens · v45

Original peaceful solo environmental puzzle. No combat, timers, login or camera permission. Seven playable worlds: Rosewater Terrace, Moonmist Sanctuary, Indraloka Sky Court, Lotus Lake of Svarga, Amaravati Hall of the Sun, Chandra’s Moon Labyrinth, and Meru Palace of Seven Terraces. The celestial settings respectfully draw inspiration from Hindu mythology; this is a fictional adventure, not a representation of scripture.

## Controls and rules
- Choose fox, elephant, or sacred cow; new worlds have their own default animal unless one is selected manually.
- Tap a glowing stone to walk along the connected graph. Collect every golden seed and reach the gate.
- Pinch to zoom (0.72–3.2×); move both fingers together to pan. Mouse wheel and +/− provide alternate zoom; reset restores the camera and framing.
- Drag a bridge handle or the bridge itself to rotate it. Drag the lift vertically between floors. Mechanism buttons are accessible alternatives. No rotation while occupying a bridge.
- Drag empty space horizontally/vertically to orbit the actual 3D world. Rotate and tilt buttons and 3D reset are alternative controls.
- Worlds 3–4 retain the permanent halo-alignment rainbow paths.
- Worlds 5–7 use nine temporary optical joins: physically separated balcony ends must overlap in the orthographic projection. When aligned, the gold/blue markers turn green and a path becomes walkable. Rotating disconnects the path again; the camera holds the joining angle while traversing. World 6 also has a rotating bridge; world 7 uses a two-floor lift and vertical camera tilts.
- Arrow keys/WASD move, R/M rotate bridges, L toggles lift, Q/E orbit. Gamepad directions/A/B/X/LB/RB are supported where the browser exposes gamepads.
- Hint, restart, world select, sound, fullscreen.

## Architecture
- perspective.mjs: original larger world geometry and exact orthographic projection-based connection tests.
- puzzle.mjs: deterministic node graph, bridge/lift connectivity, dynamic optical links, BFS route and progress.
- zoom.mjs: focal-point zoom and midpoint panning math.
- scene.mjs: original procedural 3D art, three walking animals with articulated legs, trunk/tail motion, orthographic orbit, cached geometry, GPU-projected WebGL plus 2D fallback.
- game.mjs: pointer-capture gestures, direct object dragging, multi-touch, camera framing, animation and sound. Independent game opened only on demand. No external dependencies.

All games are local; no leagues or scoring backend. The puzzle graph prevents falls and invalid transitions.
