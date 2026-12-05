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
