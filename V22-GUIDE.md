# FaceShooter V22 — Virtual PvP Arena

**This is a virtual 3D arena, not AR camera targeting.** Human players control their own fictional robot avatars. No camera frames, person recognition, real-world target identification or GPS-directed hit detection is used in the new mode. Legacy camera minigames remain separately accessible.

## Play with two phones (or up to ten)
1. Deploy frontend and backend V22 to the existing Render services. Keep MongoDB name `cambattle` (or your actual existing database); keep existing service URLs and origins. Check `/release.json` and `/api/health` for `22.0.0`.
2. Use different accounts on each device. One active session per account still applies. The default lobby tab is now `PvP / ห้อง`. Open GPS on each device and allow location (existing private-room admission rule: host radius ≤1 km including uncertainty). No camera permission is needed in Virtual PvP.
3. Host selects 1v1 through 5v5, BO3 or BO5, `VIRTUAL PvP`, and optional password. Share the room code privately. Everyone joins and selects a team and loadout, presses READY; host presses START MATCH with LIVE/WS connected.
4. Hold directional controls to move your **virtual** avatar. Drag the scene to turn. Hold the round action button to fire in the synthetic game; circular-arrow icon reloads. PC: WASD, drag or arrow left/right, Space, R. Only virtual avatar and cover coordinates are used in the game calculation. Avatar HP starts at 100; eliminated players wait for next round.
5. Win by elimination or remaining team HP at the round time limit. First to 2/3 rounds wins BO3/BO5. Result and MVP use the old team career storage. A tie is possible if neither side has more round wins. The current prototype has fixed virtual ammunition/HP rules for both cosmetic loadouts. The viewmodel is a lightweight procedural 3D game blaster, not the original animated GLB rifle; the two original GLBs remain in the armory.

## Network/architecture
- Existing single authenticated WebSocket transports input and server room snapshots; no second socket. The client sends at most one outstanding input request about every 160 ms. Server ticks about 100 ms; stale inputs stop. The server accepts only room/round-matching input sequence IDs, clamps movement and owns HP, ammo and outcomes. Transient input acknowledgments do not flush MongoDB. Result storage uses existing persistence. Room state is in memory, not durable on a backend restart.
- GPS is used only for the legacy shared room admission and ready rules, not for arena movement or combat. Physical locations are not sent to peers.
- Keep one backend instance. Do not deploy duplicate versions with different database/session settings. A mobile WebGL 3D context is required for the new mode; if unavailable an error is displayed. Fullscreen support depends on browser. Custom HUD from V21 remains for legacy modes; new virtual arena controls currently use the fixed responsive layout.

## Verification
`npm test` uses Node's built-in test runner. The integration test starts a real local HTTP server, creates two distinct accounts, joins one room, sends valid virtual inputs, and asserts the same changed HP from both sessions. Deterministic tests cover 1v1–5v5, duplicate inputs, cover, elimination, reload and BO3/BO5. See TEST-RESULTS.txt for actual results. No live MongoDB, Render, mobile WebGL or real WebSocket wire test was executed in this environment. Run `npm install`, `npm run build`, and `npm test` locally with network access before deployment. Do not treat passing server tests as a mobile performance guarantee.
