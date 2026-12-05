# FaceShooter V25 — AR DUEL

เพิ่มโหมดยิงผู้เล่นจริงผ่านกล้องมือถือ (ตรวจจับคนบนเครื่อง, HP ฝั่งเซิร์ฟเวอร์เป็นผู้ตัดสิน) ดู `V25-AR-GUIDE.md` ก่อนติดตั้ง

# FaceShooter V24 — Terms & Privacy

เพิ่มข้อกำหนด 18 ข้อ จัด 5 หมวด และยืนยันฉบับใหม่ก่อนเข้าเกม ดู `V24-TERMS-GUIDE.md` ก่อนเปิดบริการสาธารณะ

# FaceShooter V23 — Secure Install & Permissions

ดู [V23-INSTALL-GUIDE.md](V23-INSTALL-GUIDE.md) สำหรับขั้นตอนติดตั้ง PWA, การยินยอม, การขอสิทธิ์ และ HTTPS บน Render.

# FaceShooter V22 — Virtual PvP Arena

See [V22-GUIDE.md](V22-GUIDE.md) first. The new default room type is a virtual multiplayer 3D arena, not a camera combat mode. Older sections below document legacy releases.

# FaceShooter V21 — Icon HUD & API Efficiency

- Open **Settings → จัดปุ่ม** to move/resize the virtual HUD icons, toggle labels and choose a handedness preset. Arcade includes separate AK/M4, reload and virtual drone-confirm controls. Team mode shows selected loadout and supports drone-confirm/camera/switch/settings/fullscreen/leave; weapon selection remains in the team lobby. Tap a virtual drone, then press the drone icon to confirm. No camera-based recognition.
- Coalesces concurrent HTTP reads and orders cloud-setting writes; removes redundant disconnect fetch and camera-background requests. See `V21-AUDIT.md`.
- Use the same `MONGODB_DB=cambattle` (or your existing configured name), session keys and Render settings. Deploy both frontend and backend; `/release.json` and `/api/health` should report 21.0.0.
- Run `npm install`, `npm run build`, `npm test` before deployment. Tests are not a substitute for actual browser/device and network tests.

# FaceShooter V20 — Live Camera HUD

## Scope
- Full-viewport local camera in the existing Arcade and Team modes with a cyan visor frame, compact status panels, weapon inventory thumbnails, and safe-area controls. Cover mode crops the camera image when aspect ratios differ, never stretches it.
- Team shield rooms (1v1–5v5, BO3/BO5) retain the existing server-authoritative virtual team HP and round logic; the existing Quick Play remains a points competition. Select ห้องดวล HP from the lobby for team shield mode.
- The on-screen drones are virtual screen-space game objects, not detected humans. No new person tracking, real-person targeting, first-person weapon overlay aimed at people, or camera upload is implemented. The existing GLB gallery remains separate from gameplay.
- Team battle displays the existing WebSocket RTT metrics and supports opening settings without deliberately stopping the camera; interactions remain blocked while settings are open.
- Existing database name and account/session identifiers are unchanged. Use your existing Render environment settings and deploy both services at the same commit.
- Verify frontend `/release.json` and backend `/api/health` report version `20.0.0`. Test on two actual phones with distinct accounts; camera permissions and actual frame rate depend on the devices and network.

# FaceShooter V19 — Account & Mobile Update

- One active login session per account, enforced on HTTP and WebSocket authentication. A new successful login revokes the previous token and disconnects its WebSocket. Both devices receive a status message (old device on its next request if offline). This is session-based, not physical hardware identification. Multiple tabs sharing one token count as one session.
- Remember this device is opt-in. Split hosting stores the bearer token in browser storage for up to seven days; unchecked uses session storage with a 12-hour server expiry. Passwords are not stored in browser storage. Only token hashes are persisted by the server, including up to eight recently replaced sessions for notifications. Log out on shared devices. Existing pre-V19 sessions must log in again.
- Account data continues to use the existing MongoDB `cambattle` database (do not rename it), UID, coins, diamonds, friends and inventory. Keep one Render backend instance as the current snapshot store does not support concurrent writers. Do not rotate the database URI or session protocol for branding.
- Cloud settings are fetched when an account signs in. Previously configured devices retain their own FPS, quality, HUD layout, fit and FPS display preference. A new device restores the cloud settings if present. Edits are saved locally per account and uploaded after a short debounce in the lobby when the cloud connection is available. Manual backup and restore remain available; no automatic retry after a failed upload. Do not store GPS or camera permission in cloud settings.
- Responsive portrait login/lobby and landscape competition, safe-area padding, compact short-screen controls, existing FaceShooter cover/branding and manifest. Actual fullscreen and rotation depend on the browser. No change to the existing virtual-target camera gameplay.
- Deployment: extract the contents into the existing repository root, preserve `.git` and `.env`; run `npm install`, `npm run build`, `npm test`; deploy both Render services. `MONGODB_DB=cambattle` (or the database already in use). `/api/health` should return version `19.0.0`; frontend `/release.json` should report `19.0.0`.
- Verification: automated HTTP tests use a local JSON store including restart; WebSocket replacement uses a fake WebSocket adapter. Real WebSocket wire tests skipped because ws is not installed; Vite build cannot run because vite is not installed. No live Render/MongoDB or actual mobile rendering test.

---

# FaceShooter V18.1 — Brand & Login refresh

## What's new
- New Login / Registration and lobby artwork uses the supplied FaceShooter cover, compressed to WebP. The brand mark, red-black login style and versioned Home Screen icons are linked in the actual UI, not just copied into public/.
- One-time entry/shine animation, pending spinner and reduced-motion support. No new animation in live gameplay. No game-rule or transport changes from V18.
- The visible Login build label and `/release.json` identify frontend 18.1.0; `/api/health` identifies backend 18.1.0. An old CAM//BATTLE login is not expected from the new frontend.
- Keep the existing Render service URLs, MongoDB database and collection. The default configuration returns to `cambattle` for compatibility with V17. If your actual existing database has another name, preserve it. Branding does not require renaming or migrating a database. Existing token storage keys and game data are left unchanged.

## Deploy
1. Extract the ZIP. Copy **contents** of `faceshooter-v18.1` (including `src`, `public`, `server`, `index.html`, and `package.json`) into the original Git repository root, not into an extra nested folder. Keep `.git` and private environment files. Do not push credentials.
2. Run `npm install`, `npm run build`, `npm test`. If build succeeds, commit and push. Deploy latest commit on BOTH Render services. Static site build command: `npm install --include=dev --no-audit --no-fund && npm run build`; publish directory `dist`; root directory empty if the repo root contains package.json. Keep the same API URL and FRONTEND_ORIGIN. Backend settings unchanged.
3. Open the **frontend** URL followed by `/release.json`. Expected `frontendVersion: 18.1.0`. If old or missing, inspect static site deploy commit and publish directory. Open backend `/api/health` separately for version 18.1.0.
4. Open the frontend in a private window or hard refresh (Ctrl+F5). If an existing mobile shortcut still uses the old icon, remove the shortcut and add it again from the updated site. iOS/Android install behavior depends on browser support; not a native APK/IPA.

## Scope
This is a branding update, not proof of production deployment or actual device/network performance. The current frontend environment does not have all npm dependencies installed; see TEST-RESULTS.txt for checks performed. Live gameplay behavior remains unchanged. Models and historical notes remain bundled.

---

## Historical V18 documentation (not current release validation)
# FaceShooter V18 — Ping & Branding Update

## Upgrade from V16
- Create a private room immediately, even while GPS is acquiring a fix. Host and joining players must still grant GPS, pass the conservative 1 km radius (including uncertainty), and meet the original server ready/start requirements. A room is not permission to start a match without GPS.
- Room administration and GPS use authenticated HTTPS requests even during WebSocket reconnect. Live token collection remains on WebSocket. If a room command fails, refresh the authoritative state before retrying. When WS is unavailable, the client polls state every 3 seconds; match start still requires the host's live connection.
- First granted browser position is submitted immediately; high accuracy watch and periodic refresh, stale/invalid/over-100m fixes filtered, requests serialized, GPS revoked on background or stop. Server holds a previously accepted fix only until its 40-second TTL; a weak new reading does not immediately erase a still-fresh valid reading. Accurate fixes are not guaranteed indoors. Exact positions are not shared with other players.
- Room screen displays GPS status, uncertainty, consent controls and command failure feedback. GPS changes refresh lobby eligibility. Health endpoint returns version 18.0.0 for deployment diagnostics.
- Camera game rules unchanged: actual local camera, abstract token targets, team virtual shields, BO3/BO5. No real-person detection or aiming. Do not run while looking at the phone; play stationary in a safe private area.

## Deploy / verify
1. Back up project and database, preserve `.git` and existing Render environment variables. Replace source with V17; never commit `.env` or credentials.
2. Run `npm install`, `npm run build`, `npm test` on your own machine. Both frontend and backend must deploy the same commit. Keep one backend instance.
3. Open the actual backend URL followed by `/api/health`; expect `{"ok":true,"version":"18.0.0"}`. Open the frontend via HTTPS directly in Safari or Chrome. If the static site's Permissions-Policy is configured, use `camera=(self), geolocation=(self), microphone=()`.
4. Log in, open Rooms, select team size and BO3/BO5, create room; copy the room code privately. Host and guests enable precise location, wait for GPS READY, then join, enable camera, and press READY. Start after all players are ready and host WS is live.
5. If GPS accuracy is worse than 100m, do not fake coordinates; wait in a safe open area, verify phone location permissions and device automatic time. If creation fails, check backend health/version, frontend API URL, allowed origin, and exact displayed error; leave old rooms/queue if applicable.

## Verified / not verified
Node 22.16.0: 81 tests passed, 0 failed, 2 skipped (real ws package unavailable), including a real localhost split HTTP API test using ten accounts and local JSON store, not Atlas. Syntax parsed 67 JS/JSX files, no errors. Vite build attempted and failed: `vite: not found`. Actual browser, GPS hardware, real WebSocket, production Render and Atlas remain unverified. Rooms/sessions remain in memory; backend restart loses active rooms/sessions. No guarantee of 100% availability or GPS precision.

## Previous V16 documentation (historical)
# CAM//BATTLE V16 — Live Camera Teams

Install as a complete replacement for V15; back up the project/database, keep `.git` and the existing Render environment variables. Deploy frontend and backend together. Use one backend instance.

## What changed
- Team room 1v1, 2v2, 3v3, 4v4, 5v5 now uses the local live camera as the only match background for participants. No simulated environment, no recorded/uploaded camera frames, no camera processing, no player recognition or real-person aiming. Spectators see scores only.
- Open camera in the lobby, grant the browser permission, wait for the first decoded frame, then press Ready. Camera readiness is a local UI guard (not a server-verifiable attestation). GPS and all-ready server validation remain. Camera can stop briefly during switching; explicit front/back facing requests, stop on background/portrait/exit. The camera cannot guarantee support for every phone or FPS.
- During rounds, the full-screen overlay shows team scores, round timer, camera switching and local abstract collectible tokens. Selecting a token is independent of the physical image. No actual-person hit detection and no weapon viewmodel over the live camera. Existing GLB models stay in the separate inventory gallery.
- New optional VIRTUAL HP room rule (default in room creation UI; API defaults to previous score rules for compatibility). Collect abstract tokens for +10 points. Each team's shared virtual shield = max(0,100-floor(opponent round points/team size)). At zero, the round ends; the losing team sees YOU DEAD during the break (or in the final report), and all shields reset next round. Subtle edge-color feedback signals virtual shield loss. This is shared team HP, not individual hit points. No actual person is a target. The score-only rule remains available. BO3/BO5 supported in all private team room sizes, including 1v1. Existing separate quick-play modes unchanged.
- V15 GPS, membership, teams, ready checks, match history and rewards remain; the camera stage does not transmit video to peers. Existing sessions and models preserved.

## Verification and limitations
`npm test`: 77 passed, 0 failed, 2 skipped (ws dependency absent). 65 JavaScript/JSX files syntax-parsed using TypeScript. The Vite build was attempted but failed because Vite/dependencies are not installed in this environment. No live camera, browser render, actual WebSocket, Atlas, or multi-phone end-to-end test has been completed. On Windows run `npm install`, `npm run build`, `npm test` before deploying. See TEST-RESULTS.txt. Do not use in roads, crowded areas, or while running with eyes on a phone.

## Previous V15 documentation (historical; camera behavior superseded by V16)

# CAM//BATTLE V15 — Team Operations

Upgrade from V14. Use the same Render frontend/backend services and MongoDB configuration. Deploy both services together. Back up the existing project and database, preserve `.git`, and never commit `.env` or credentials.

## New team rooms
- Lobby > ห้อง: create a private room with 1v1, 2v2, 3v3, 4v4 or 5v5; optional password and opt-in score spectators. Share the room code privately. No public discovery or map of nearby members.
- GPS is consent-based. The server validates fresh positions and conservative 1 km distance (including reported accuracy) to the host on admission, readiness and first countdown. It never returns coordinates to room participants. GPS can be spoofed and is not an identity or safety guarantee.
- Two teams (ALPHA and BRAVO), balanced capacity, switch to an available team, select AK/M4 as cosmetic equipment, ready/unready, host kick in lobby, and host start only when both teams are full and all players are ready. Changing a loadout resets that player's ready state; team changes or member joins/leaves reset readiness.
- New team competition is a **fully virtual graphical-target arena**, separate from the existing live camera modes. No person detection, physical-person hit detection, targeting, or in-camera weapon rig added. The previous 1v1 camera modes and training remain accessible; new team loadouts do not alter scoring.
- BO3 or BO5; 60 seconds per round, 10 seconds countdown, 5 seconds between rounds. The server assigns private one-use target IDs, adds 10 points on valid collection and rejects replays/too-frequent commands. Team scores decide each round. Tied rounds count toward the limit without granting a win; if no team reaches the threshold, the greater number of round wins wins, or draw when equal. MVP is highest individual total; name breaks ties.
- Spectators see scores, team roster and results, not target IDs or video. Host rematch resets the series when the roster is still full. Leaving an ongoing match cancels it; brief connection interruptions can resume while the room still exists. Rooms are in memory, expire after 30 minutes in lobby or 60 minutes after completion, and cannot survive backend restart. No automatic team matchmaking; existing Quick Play remains 1v1.
- Team Career saves 30 recent team results, cumulative stats, daily progress (UTC) and achievements in existing user records, no new paid rewards or ranking changes. Existing MongoDB adapter is retained; test uses local JSON store, not Atlas.

## Verification
Run `npm install`, `npm run build`, `npm test` locally. 72 passing tests, 2 skipped because `ws` is unavailable in this test environment; JSX syntax parsed with TypeScript. npm offline install failed because the Vite plugin was not cached. Browser UI, production build, actual WebSocket networking, GPU, Render, MongoDB Atlas and 10-phone concurrency remain unverified. Server-side rate and replay checks do not constitute full anti-cheat. Use one backend instance for in-memory rooms.

## Previous V14 documentation

# CAM//BATTLE V14 — Resource Center & 3D Gallery

Full V13 project with V14 updates. Uses the existing Render Static Site + Web Service and MongoDB configuration. Keep the existing Git repository, environment variables and database. Do not commit secrets.

## V14 changes
- Original three-column lobby, compact navigation, Resource Manager, optional 3D gallery. No borrowed game UI art or character assets.
- Two selected GLB files, embedded textures resized to at most 1024px. All original animation clips are retained. M4 legacy specular/glossiness materials converted approximately to PBR; appearance may differ. Gallery supports orbit, zoom, preview of draw/idle/reload/holster clips where available, and material tint on the identified collectible mesh. Sticker and accessory selections remain as cosmetic metadata, not 3D decals or detailed attachments. No in-camera weapon rig.
- Actual model download progress, SHA-256 and size checking, browser Cache Storage with cancellation and clear cache. Cache covers the two GLBs, not the full website, audio or physical environment. No camera image storage or upload.
- Front/rear camera selection in graphical target competition, practice and local camera preview. Old marker mode remains rear-only. Stop existing camera tracks before starting the other camera. Front/rear availability depends on device and permission. Switching can briefly interrupt video.
- Quick Play queue for consenting players of the same graphical target mode; expires in 2 minutes. Best-of-three remains server-scored. No new physical-person targeting or real-world HP detection.
- Cloud Settings: Settings > Share > backup/restore; authenticated, explicitly confirmed restore, normalized whitelist. Uses the same MongoDB snapshot. Not automatic cross-device synchronization.
- Adaptive pixel ratio in the standalone 3D gallery (not adaptive camera FPS). Existing network metrics, reconnect and anti-duplicate/server-side score validation retained; no new spatial audio or comprehensive anti-cheat. Rank and real payments remain disabled.
- Removed optional hand-tracking UI and external MediaPipe dependency to reduce resource usage; the two selected models replace the original low-poly gallery.

## Installation (Windows CMD)
Extract ZIP, copy contents into existing repository preserving `.git`, `.env` and other local configuration. `npm install --include=dev --no-audit --no-fund`, then `npm run build`, then `npm test`. Run `npm run dev` for local development, or deploy the frontend and backend together. Three.js is a new dependency. Models are bundled in public/models, each under 100 MB; no Git LFS required for these optimized files. For mobile, use HTTPS, allow camera/location in browser and rotate landscape. Set Render Static Site Permissions-Policy header to `camera=(self), geolocation=(self), microphone=()` if not already configured.

## Verification and limitations
65 tests passed, 0 failed, 2 skipped (WebSocket dependency needed). Syntax parser checked 59 JS/JSX/MJS sources. Verified GLB header/buffer bounds, clip names, hash and size. Tested new HTTP cloud-settings and quick-match API locally with two accounts. npm install timed out in this environment; `npm run build` failed with `vite: not found`. No actual GPU rendering, mobile camera, real WebSocket, Render or Atlas end-to-end verification. No guarantee of all-device support or zero lag. See TEST-RESULTS.txt and MODEL-LICENSES.md. Models are for standalone gallery/virtual entertainment; live camera mode uses abstract screen targets. Do not point phones at people as targets or use while running or in traffic.

---

## Earlier version reference (V13 and older; superseded where described above)

# CAM//BATTLE V13 — Live Camera Series

## V13 update (on the full V12 source)
- New default mode: Best of 3. Five minutes per round, ten-second countdown per round, both players ready each round. A round is won by highest virtual-target score; first to two round wins wins the match. If three rounds end without two wins, the match is a draw. Score and ammunition reset each round; final result aggregates score/hits. Server owns round state and validates target IDs; stale round-ready requests are rejected.
- Rear camera is displayed locally at native aspect ratio, not mirrored, not filtered. No generated scenery or environment map. Camera preflight waits for a decoded frame, checks WebSocket connectivity and attempts to preload local countdown audio (tone fallback if a file cannot load). The user must grant browser permissions. A camera startup timeout is surfaced in the ready panel. The preflight is client-side; not proof against modified clients.
- Compact HUD, two round-win indicators and winner-name result card. Round history is recorded in match history metadata.
- This is a **virtual-target score contest with live camera background**, not a real-person aiming, hit-detection or physical cover system. No image or location mapping is added. Play in a safe stationary area. No new GLB models or FPS model animations were integrated in this release; the V12 inventory remains unchanged.
- Existing Render Static Site + Web Service config remains the same. Deploy both services at the same commit. Back up data first; keep only one backend instance for the Mongo snapshot store. Do not upload .env or credentials.
- For local testing: `npm install`, `npm test`, `npm run dev`. Use HTTPS for real phone camera access and test two separate accounts on the same backend.
- Testing: see TEST-RESULTS.txt. No real handset/Render/MongoDB Atlas or Vite build verified in this environment. The WebSocket integration tests require npm dependencies. FPS is hardware-dependent, and the ready check does not guarantee an uninterrupted camera stream or network.

---

## Historical V12 documentation (some details are superseded above)

# CAM//BATTLE V12 — Armory & Camera Arcade

## What's new / วิธีใช้งาน V12
- UID 13 หลักแบบไม่ซ้ำ สร้างฝั่งเซิร์ฟเวอร์และย้ายบัญชีเก่าอัตโนมัติ ค้นหาเพื่อนได้ด้วยชื่อหรือ UID; คลิกโปรไฟล์เพื่อคัดลอก UID
- AK และ M16 เป็นอุปกรณ์เริ่มต้น (ใช้ key `m4` เดิมเพื่อความเข้ากันได้) ร้านค้าแสดงซื้อแล้วและซ่อนราคาอุปกรณ์เริ่มต้น; สกิน/สติกเกอร์/ธีมอุปกรณ์ซื้อด้วยเหรียญเกม ราคากำหนดฝั่งเซิร์ฟเวอร์ ใช้เพชรจริงยังไม่ได้
- หน้าแต่งอุปกรณ์ใช้ภาพอ้างอิงที่ผู้ใช้ส่งมาในรายการ และโมเดล Low-poly หมุน 360 องศา สกินเปลี่ยนสีและสติกเกอร์ประดับโมเดล; ธีม Red Dot / X2–X8 เป็นของตกแต่งเท่านั้น ไม่ใช่ระบบเล็ง/ซูม
- Camera Battle (Time Attack) 5 นาทีเป็นค่าเริ่มต้น ไม่ใช้ QR ใน UI ล็อบบี้ใหม่ เปิดกล้องหลังจริงและแข่งขันแตะเป้าหมายกราฟิกที่แยกจากคนจริง; ไม่ใช่ระบบตรวจร่างกายหรือการเล็งผู้เล่นจริง โหมด QR บนป้ายเกมเดิมเก็บไว้ใน backend สำหรับความเข้ากันได้ แต่ไม่แสดงเป็นตัวเลือกใหม่
- ชุดตกแต่งถูกส่งเป็น snapshot ตอนสร้างแมตช์ แสดงชื่อชุดใน HUD; ไม่ใช่โมเดลปืน 3D ซ้อนบนภาพกล้อง การสลับ AK/M16 และการเติมกระสุนในโหมดเป้าหมายใช้เซิร์ฟเวอร์คำนวณ มีเสียงและแถบสถานะรีโหลด ไม่จำลองการทำงานของอาวุธจริง
- เมนู Rank แสดง Coming Soon ยังไม่เปิดการแข่งขันจัดอันดับ
- V12 ใช้ฐานข้อมูลเดิมแบบ snapshot, Static Site และ Backend แยกบริการเหมือน V10/V11. ต้อง deploy ทั้งสองบริการจาก commit เดียวกัน. ใช้ MongoDB เพียงหนึ่ง backend instance และสำรองข้อมูลก่อนอัปเกรด
- การเล่นแบบเป้าหมายกราฟิกออนไลน์ไม่ต้องเปิด GPS; GPS เดิมยังอยู่สำหรับระบบป้ายเกมเก่า. ไม่มีการส่งวิดีโอออกจากเครื่อง

## Render (V12)
Backend Build: `npm install --prefix server --omit=dev --no-audit --no-fund`

Backend Start: `npm --prefix server start`

Frontend Build: `npm install --include=dev --no-audit --no-fund && npm run build`

Publish Directory: `dist`

Environment variables ใช้ค่าเดิม (`BACKEND_ONLY`, `FRONTEND_ORIGIN`, `MONGODB_URI`, `MONGODB_DB`, `REQUIRE_MONGO`, `NODE_VERSION`, `VITE_API_URL` ตามฝั่งที่กำหนด)

## Validation
`npm test`: 55 passed, 0 failed, 2 skipped (requires actual ws package). TypeScript parser checked syntax of 48 JS/JSX/MJS files. npm ping failed EAI_AGAIN (DNS), so actual Vite build, MongoDB Atlas, real WebSocket package and Android/iOS testing remain unverified. No guaranteed FPS or latency. Real camera requests require HTTPS and device permission. Some mobile browsers do not permit forced fullscreen or orientation lock; the landscape gate remains in use. Scrollable internal lists are intentional.

---
## Previous version notes (historical, not all apply to V12)

# CAM//BATTLE V11 — Shared Settings, Wallet & Inventory

## V11 update

- Lobby is a viewport-height shell with fixed navigation tabs (Play, Friends, Online, Rooms, Inventory, Stats, Marker). Only the content pane scrolls if a long list or tiny screen requires it. Fullscreen remains subject to browser support.
- Settings → แชร์โค้ด: copy CB11 code or share URL. Open the link or paste it into the Share tab, check preview, explicitly confirm. Only normalized display/audio/control preferences and layouts are included; no identity, currency, token or GPS data. Settings are local per account on the current browser, not cloud-synced. Old preferences are used as a migration fallback.
- Gold coins remain the existing earnable currency. Diamonds start at 0 for old and new accounts, returned by backend; only diamonds have a plus button. Top-up is an informational placeholder: no payment, no purchase endpoint, no packages and no money accepted.
- Inventory contains the two default virtual items AK/M4. Canvas 3D low-poly illustrative models support drag, pitch and 360° yaw slider; not physical models. Default skin and locked future skin slot, no purchases or selection of additional skins yet.
- Inventory → ทดลองกับกล้องจริง: explicitly allow rear camera, tap abstract targets for local practice with sound, ammo and reload, local scores only. Video stays on device; camera stops on close, page hidden, or portrait rotation. No recognition of real people. Use only in a safe stationary play area.
- Existing Render Static Site / Web Service, MongoDB and URLs/environment settings unchanged. Deploy BOTH services from the same V11 commit; Backend now returns diamonds and starter inventory. No new collections required; old accounts default diamonds to zero. Keep database backups and do not run two backends against same snapshot.
- Before committing check git status, exclude .env, data and secrets. Rotate exposed database credentials.
- Verification: syntax and Node tests are available. Actual Vite build, ws integration and mobile camera tests require dependencies and devices. See TEST-RESULTS.txt.

---

## Original V10 deployment guide

V10 changes deployment/authentication, not the existing gameplay mechanics. Real camera AR uses designated game markers on equipment/stands, not body recognition. Use in a safe private play area with consenting players. Camera video remains on the device. Existing V9 settings, profile, history, EXP, virtual target modes, room and networking code are retained.

## Deploy on Render (recommended manual steps, same GitHub repository)

Unzip and copy the project files (not the outer folder) into your existing repository. Do not delete .git, .env, or existing data. Do not commit secrets. Commit/push normally. You can reuse the existing V9 Web Service for the backend so no second backend writes to the same Mongo snapshot. **One backend instance only.**

### 1. Existing or new Backend Web Service

- Repository: same project repo, branch `main`
- Name: `cam-battle-backend` (or reuse existing name / actual URL)
- Runtime Node, region Singapore, root directory blank
- Build Command: `npm install --prefix server --omit=dev --no-audit --no-fund`
- Start Command: `npm --prefix server start`
- Health Check Path: `/api/health`
- Instance count: 1. Free works for testing; Starter reduces idle cold starts. No frontend build required.

Environment variables (backend only):

```
NODE_VERSION=22.16.0
BACKEND_ONLY=1
REQUIRE_MONGO=1
MONGODB_DB=cambattle
MONGODB_URI=<your Atlas URI, with a rotated password>
FRONTEND_ORIGIN=https://YOUR-STATIC-SITE.onrender.com
```

Use exact frontend origin without trailing slash. Remove old `PUBLIC_ORIGIN` or leave unused (split mode takes precedence). COOKIE_SECURE is unnecessary for split mode; cookie authentication is used only in all-in-one mode. Do not set PORT manually on Render. Atlas must allow the backend outbound IP ranges, NOT the static site. Test `https://YOUR-BACKEND.onrender.com/api/health`. A 404 at backend `/` is expected with BACKEND_ONLY=1. Reuse the same database name and collection `game_state`; no schema migration needed. Do not run V9 and V10 simultaneously against it.

### 2. New Static Site

- Repository: same project, branch `main`
- Name `cam-battle-frontend` (example; actual Render URL may differ)
- Root Directory blank
- Build Command `npm install --include=dev --no-audit --no-fund && npm run build`
- Publish Directory `dist`
- Environment variables:

```
NODE_VERSION=22.16.0
VITE_API_URL=https://YOUR-BACKEND.onrender.com
```

Never put MongoDB URI, passwords, session tokens or secrets in any VITE_* variables. VITE_API_URL is a public HTTPS origin only; do not append `/api` or `/ws`. It is compiled into the build. If changed, rebuild the static site. Add Redirects/Rewrites: Source `/*`, Destination `/index.html`, Action Rewrite. Open the static site's URL to play, not the backend URL. If the actual static URL differs from the initial guess, update FRONTEND_ORIGIN on backend and redeploy. If the actual backend URL differs, update VITE_API_URL and rebuild static site. `render.yaml` is an optional two-service Blueprint; manual setup is best if reusing existing service. The Blueprint asks for the actual URLs and Atlas URI and uses Starter for backend. Avoid creating an extra backend using the same DB.

### 3. Verify

- Backend health JSON `{"ok":true}`; check logs for Mongo startup error.
- Static site loads, register or login from two separate browsers or devices with different accounts. A V9 cookie does not carry over: log in again, same accounts and stats in Atlas.
- Browser Network: OPTIONS on backend followed by `/api/login` 200; `/ws` upgraded to 101; messages on socket. If CORS/403, verify exact FRONTEND_ORIGIN and VITE_API_URL.
- Send friend invitation, accept and join a virtual target mode; verify synchronized state, ping, disconnect and reconnect. Test avatar and history. Real-camera mode also requires permission and existing game marker/location conditions.
- Restart backend: accounts/EXP persist if Atlas connected; active rooms and sessions in memory are lost. Free instances may sleep. Test actual Android/iOS before public release.

## Local dev / all-in-one (unchanged)

Node 22 recommended. With no FRONTEND_ORIGIN, BACKEND_ONLY or VITE_API_URL configured, root `npm install`, `npm test`, `npm run dev` (Vite localhost:5173, backend localhost:8080 proxied). Production all-in-one: `npm run build && npm start`. Node does not automatically load `.env`; pass environment variables or use `node --env-file=.env server/index.mjs`. Vite reads `.env` files. `compose.yaml` and Dockerfile are legacy all-in-one options; not the split Render deployment. To test separate origins locally, run `FRONTEND_ORIGIN=http://localhost:5173 BACKEND_ONLY=1` on backend and `VITE_API_URL=http://localhost:8080` on Vite (set env variables using syntax for your shell), then open localhost:5173. For phones use HTTPS.

## Auth and performance design

Split mode uses a random server-generated session token, hashed server-side and sent as Authorization Bearer for HTTP; the WebSocket handshake offers `cb-v1` and an authentication subprotocol. The server negotiates only `cb-v1` and does not echo the token. Session token is stored in sessionStorage (or memory when storage unavailable), not in URLs and not in the database. It survives reload in the same tab, expires on server after 7 days, and is invalidated on logout. A server restart clears sessions. Unlike an HttpOnly cookie, sessionStorage is accessible to JavaScript: mitigate XSS, do not add untrusted scripts, and use HTTPS/WSS. Do not log request authorization headers or WebSocket subprotocol headers. Only exact configured frontend origin allowed, CORS preflight supports Authorization and Content-Type. CORS is not a substitute for auth. The legacy cookie mechanism remains for local/all-in-one mode. Avatar images are fetched with authorization then displayed as local blob URLs.

Static assets served from Render CDN; gameplay uses direct WSS connection to backend. This reduces frontend serving workload but does not guarantee lower RTT or no lag. Browser camera FPS depends on device. Backend remains single-instance and MongoDB snapshot store has scalability limits. No real device or production network benchmark included.

## Tests

Run `npm install && npm test` at project root. Includes original V9 suite plus split HTTP, mock browser API and WebSocket adapter tests; real WS wire tests need installed `ws`. See TEST-RESULTS.txt for exact results and limitations of this build. Test Atlas, actual Vite build and Render deploy yourself because they could not be verified here.

## V10.1 — GPS permission hotfix
- The GPS button now requests browser permission immediately on tap, before the existing location sharing workflow starts.
- Distinct messages for HTTPS, blocked Permissions-Policy, denied permission, unavailable location, timeout and backend rejection. Denial does not leave the button stuck in sharing mode. Cancelling the request invalidates late callbacks.
- Open the deployed **frontend** URL directly in Safari/Chrome. Allow location access for the browser and the site, including precise location if available. If permission was previously denied, reset it in the browser/site settings. A website cannot override a phone's permission denial or turn on system location itself.
- Render Static Site → Headers: check that there is no header blocking camera or geolocation. If you configure Permissions-Policy, use `camera=(self), geolocation=(self), microphone=()` for the frontend document. No backend environment variables or database changes are needed for this hotfix.
- The existing range checks and game-marker rules have not been changed; use stationary game markers in a designated private play area, not people as shooting targets. Live camera imagery stays on-device.
- This update is not a new deployment. Browser-permission unit tests use mock browser APIs; actual devices and production Render/MongoDB must be tested separately.
