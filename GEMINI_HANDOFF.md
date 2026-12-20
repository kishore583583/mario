# Gemini / Google AI Studio — maintain and repair this game

You are taking over **Birthy Mario Adventure v13**, an original family-friendly side-scrolling birthday adventure. This is a source handoff, not a request to rebuild the game from a visual reference.

## Primary goal: fix the camera-driven progression
The owner reports a bug: motion capture is not working reliably and the game cannot progress correctly. The desktop test browser had no attached webcam, so the precise live-device fault is unknown; do not claim it was fixed solely by changing code or running a synthetic test.

* Verified in a live browser: the camera setup opens, the MediaPipe Pose Landmarker engine initializes successfully when the "Check tracking engine" diagnostic is used, and touch fallback starts the game.
* That test browser returned `NotFoundError: Requested device not found` when requesting its nonexistent camera.
* Version 13 already made the preview visible before video playback, added more specific permission/device errors, a 60-second model-loading allowance, retry, a tracking-engine diagnostic, lifecycle guards, a video-stall watchdog, and a "Play with N detected players" option during enrollment.
* Synthetic tests passed for hand-jump edge triggering, couch lean direction and matching distinct players after side swaps. Actual camera video, gait sensitivity, tracking across occlusion, Safari/AirPlay, and completion in camera mode remain unverified.

## Scope: preserve the game
Keep existing assets, characters, animation frames, five themed worlds, obstacles, level lengths, powers, enemies, sound, progress, checkpoints/bonus areas, touch and keyboard modes, one to four players, child-friendly difficulty, and responsive landscape TV UI. Preserve the established visual design. Only change game mechanics when necessary to fix camera input and safe progression.

## Motion-control intent
- Standing mode: gentle marching or running in place should move forward smoothly. Neutral stance stops. Leaning in the opposite direction may steer backward while moving. Raising a hand or an actual jump should trigger one jump, not repeated jumps. Crouching ducks; high knee lift kicks. Avoid cross-triggering between march, duck, jump and kick.
- Couch mode: deliberate lean moves left/right, hand raise jumps, dip ducks. No need for legs to be visible to enroll in this mode.
- Children should not need exaggerated motions, a perfect pose, or rigid left/right positions. Calibration should adapt to body size, distance, camera angle and natural posture.
- One to four simultaneous players: retain IDs/hero assignments during ordinary movement and side swaps; no fixed screen zones. When a person leaves or confidence becomes low, stop that avatar's motion, show its state, and allow reacquisition. Do not substitute another person's input.
- Make player count, camera orientation, confidence, gesture status, camera preview, and tracking loss understandable. Provide a clear, deliberate way to recalibrate or return to touch.
- Keep processing on device. No recordings, face recognition, network upload of video, or backend storage of camera frames.

## Debug by tracing the real pipeline, not guessing
1. Run the exact original game from `dist/` over an HTTPS origin (localhost is acceptable for desktop tests). Start with one player in standing mode and actual iPhone Safari or a webcam-enabled browser. Repeat with two children and couch mode.
2. Distinguish camera capture/permission → video readiness/frame timing → model loading → pose detections/confidence → assignment/enrollment → gesture events → game input → movement/collision/progression.
3. In `game.js`: inspect `setupCamera`, `loadTrackingModel`, `detectPose`, `motionTick`, `startGame`, `stopPlayerTracking`, `trackingFailed`, and `update(dt)`. In `tracking.js`: inspect `matchTracks`, `updateTrack`, `resetGestures`, and `motionGesture`.
4. Add a nonintrusive live diagnostic toggle: FPS, pose count, per-player registration and confidence, last frame timestamp/age, match margins, cameraDir, cameraSpeed, walkStrength, duck, jump, kick, autoHold, world-x, vx, and reason movement is blocked. Show a calibrated skeleton/ID overlay when needed. Do not log images or send them to remote services.
5. Check known code risks, as hypotheses rather than proven faults:
   - Inference is synchronous on the render loop and nominally throttled to 100 ms. Slow mobile inference can reduce FPS, miss short motions, or make the 300 ms input-freshness gate expire. Decouple render and inference scheduling where feasible, adjust freshness to observed cadence, and implement bounded motion timeout.
   - Standing locomotion depends on knee visibility, alternating step latches, calibrated knee offsets, and velocity, so small children or partial frames may yield walkStrength=0. Examine thresholds using live telemetry, add stable low-amplitude marching detection and avoid kick conflicts.
   - Exact-count enrollment and ambiguous assignment can prevent Start or pause trackers; check detections and confidence independently, especially with two children near one another.
   - Check gesture resets after pause, resume, orientation change, camera interruptions, and Apple Safari background/foreground transitions. Make camera failures visible and recoverable.
   - Check multiplayer spread limits (max separation prevents one avatar moving too far from the others), inactive players, obstacle collision and end-of-level criteria. Determine whether a tracking issue or intentional cooperative gating is the real cause of stalled progress.
   - Original controls use session-local torso clothing histograms and predicted body motion to maintain identities; keep this privacy-preserving behavior, improve only after testing.
6. If Gemini already has a reliable browser motion capture implementation, port the proven **tracking/input adapter** into this project while keeping the existing game. Write a small, explicit per-player input interface: direction [-1,+1], speed [0,1], jump edge, kick edge, held duck, confidence, timestamp, stable player ID. Avoid replacing the level renderer or artwork.
7. Test with the camera enabled, using real gestures in the actual target device. Do not report success on model initialization alone. If real-camera testing is impossible, clearly identify the limitation and provide a short user test sequence.

## Acceptance criteria
- Phone Safari landscape + screen mirroring: camera prompt appears, front-camera preview plays, model loads and each visible person receives a stable ID.
- One-player standing: normal standing does not advance; gentle repeated marching advances continuously through the level; stopping stops; hand raise and real jump each trigger one jump; crouch holds and releases cleanly; deliberate high knee kicks.
- Two-player standing: both can march and jump independently; when they swap sides their heroes do not swap; the tracked active players can proceed past obstacles and collect stars; no unexplained permanent autoHold.
- Couch mode: upper-body enrollment and lean/hand controls function with seated players.
- Recovery: leaving and returning to frame retains the hero; camera loss gives explicit retry; pause/resume, rotation and tab focus do not freeze game.
- At least one complete camera-mode level, including obstacles, enemy interactions and final celebration, must be exercised. Touch and keyboard still play through.
- No login, no external tracking data upload, no console-breaking errors. Maintain the same original artwork and landscape interface.
- Deliver revised source, a list of concrete fixes, validation evidence and a playable HTTPS link (if hosting is available). Explain remaining issues truthfully.

## Start by doing
Extract the handoff archive, inspect all source files, reproduce the camera problem using a real feed if available, and carry out a focused repair. Do not give me only a prompt, architecture proposal, or mockup. I want the actual edited project and a playable version. Prioritize motion capture and progression; the optional updated M-cap art can wait.
