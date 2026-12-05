# CAM//BATTLE V9 — Live Camera Landscape

React 18 / Vite / Tailwind / Node 22 / WebSocket (`ws`) / MongoDB driver. This is the full V8 source with the V9 changes, not a standalone patch. Intended for consensual AR marker tag on fixed game props and abstract on-screen target games. No body-part identification, no real weapons. Camera video stays on the device. In AR mode, the camera displays the actual surroundings; for the new default layout the full frame is preserved (contain). Existing saved camera preferences are retained. Do not use while running, driving, or near traffic. Use a controlled private playing area.

## Local development

Requires Node.js 22 (>=20.19), internet access to npm. Extract ZIP, open the folder:

```sh
npm install
npm run dev
```

Go to `http://localhost:5173`. Vite proxies `/api` and `/ws` to Node on port 8080. Default local dev uses the existing JSON file if `MONGODB_URI` is absent. Browser camera/GPS work on localhost or HTTPS; accessing another machine by HTTP LAN IP usually does not grant secure-context permissions. Use HTTPS for real phone tests. For a local production build: `npm run build && npm start`. The node process serves the Vite build and WebSocket on the same port. Environment variables are read from the process; `.env.example` is documentation, not an automatically loaded file. Use a shell or your deployment provider to set them.

## Deploy on Render (web service, not static site)

1. Put the extracted source into a private Git repository, excluding `.env` and `data/`. Create a **Web Service** from that repo or use `render.yaml` as a Blueprint. One instance only. Blueprint chooses a paid Starter plan; you can choose your desired plan manually. Check pricing before deployment.
2. Build Command: `npm install --no-audit --no-fund && npm run build`. Start Command: `npm start`. Health Check Path: `/api/health`. The server binds `0.0.0.0:$PORT`. Do not deploy Frontend and Backend as separate services for this configuration.
3. Create MongoDB Atlas database and database user with limited read/write access to `cambattle`. Authorize the service's outbound network access in Atlas. Set `MONGODB_URI` to the Atlas connection string, `MONGODB_DB=cambattle`, `REQUIRE_MONGO=1`, `COOKIE_SECURE=1`, `PUBLIC_ORIGIN=https://YOUR-SERVICE.onrender.com` (exact origin, no trailing slash). Never commit the URI, database credentials or session secrets. Set NODE_VERSION=22.16.0 if desired. If credentials contain reserved URI characters, use proper URL encoding. The URI and actual domain are not included.
4. Open the same HTTPS domain on two phones and register different usernames. Once the WebSocket connects, the header shows LIVE / WS and measured RTT. Add a friend and accept, invite using a mode, or share a private room code. For AR marker mode both devices must grant precise location and pass the existing 1 km gate. Other arcade modes use on-screen targets and do not require GPS. Real-camera AR mode asks for rear-camera confirmation; the user must explicitly open it. The match uses a five-minute server clock after both Ready and ten seconds of preparation. If camera fails, use its toggle or check browser permission. Both players press Ready, wait for the server-synchronized 10 second countdown, and play.
5. To test reconnect, turn Wi-Fi off briefly then back on, without closing the session. The server sends the current match snapshot on reconnect. The room is kept in process memory: a short connection interruption can resume (presence TTL 45 s + disconnect grace 15 s; actual timeout depends on last heartbeat). Server restart, free-service spin-down, deploy or instance replacement can end the match and require new login. No multi-instance / Redis support.

Render docs: https://render.com/docs/websocket and https://render.com/docs/web-services. Render's reverse proxy supports WebSocket connections; production uses `wss://` on the same host, no second public port.

## MongoDB and legacy account migration

With `MONGODB_URI`, no JSON file is used for account writes. The driver loads one snapshot document in `game_state`, saves via an ordered write queue and majority write concern; optimistic revision protects against stale snapshot overwrites. A conflicting writer or write error marks the store unhealthy and health endpoint returns 503. Mongo data includes accounts (salted password hashes, not plaintext), friends, coins, win/loss/draw, high score, EXP, small JPEG avatars and the last 20 completed competitive matches per player. Sessions, GPS, rooms and matches are in memory. This is a single-instance MVP, not a scalable per-user production schema. MongoDB's 16MB document limit applies. Do not run multiple instances or overlapping write-active deployments; stop the old process before replacing it where feasible. If there is a revision conflict, stop competing processes and restart the one intended instance. Back up data before migration or upgrades.

To migrate V7 `data/users.json`, stop all running servers and use an empty Atlas database; after `npm install`, set MONGODB_URI and MONGODB_DB in your shell, then `node scripts/migrate-json.mjs /path/to/users.json`. The script refuses a nonempty/previously modified snapshot. Old users start LV.1 if they have no prior EXP. In Windows PowerShell use `$env:MONGODB_URI='your URI'` (do not share it). If you prefer JSON locally, copy the old data directory after backup instead. Do not put JSON files containing password hashes in Git.

## Inherited V8 features and rules

- WebSocket push for lobby, friend requests, room and match snapshots; state-changing game and social requests use the same persistent WS. HTTP remains for login/register/bootstrap/logout, clearing location and health; legacy SSE API remains for old clients/tests, not used by the new UI. On reconnect, it fetches the room snapshot and does not automatically replay ambiguous commands.
- Ping is measured round-trip application latency every 3 s; the tooltip gives missed probes (not network packet-loss percentage). No artificial benchmark values. Server time samples align countdown. Actual latency depends on device and network.
- Private rooms: host creates an 8-character code, valid 5 minutes; second account enters code, both Ready, then 10 s countdown. AR room joins require the same GPS conditions as friend invitation. Match state and player identity are server-owned. A lost connection pauses client actions until reconnect; no background progress guarantee. Match time continues on server.
- Basic anti-cheat: authenticated sessions, same-origin WS upgrade, small message limit, rate limit, request ID deduplication (bounded per session), server-controlled scores/HP/ammo/timing, stale target and action rejection, opponent target ID not exposed, no replay before start. This does not verify camera/GPS evidence independently or prevent automated clients; QR and GPS values are client-controlled. No advanced anti-cheat or real-body hit detection.
- EXP: every account starts LV.1. Completed competitive matches award winner +25, draw +15, loser +10 EXP. Training, cancellation, surrender or disconnect do not grant EXP. Threshold for level L is 50×L; carry excess EXP across levels. Level cap 100, total threshold 247500 EXP. XP is stored and displayed in profile, lobby, friends, ranks and match header. The server applies rewards once per match in memory. Existing coins are still awarded by old rules; no changes to prior balances.
- Responsive CSS with viewport-fit=cover, safe-area insets, `dvh`, wrapping small screen UI and scrollable settings. Camera defaults to full uncut frame; letterboxing is possible. Existing custom HUD, camera FPS (30/60/120), quality presets, motion options, level, sounds and 10 sec countdown retained. 120 FPS is a request, not a guarantee. Camera orientation follows real device; no generated scene in AR. Front webcam hand control still uses external MediaPipe model and WASM files.

## Test checklist

`npm test` runs all previous server tests plus V9 tests. WebSocket protocol adapter test uses an injected fake socket for routing, auth, room/reconnect and deduplication. A separate real WebSocket wire test is included, and runs when the `ws` package is installed. `npm run build` must be run after installation. Test two actual Android/iOS phones with the same Render URL and separate accounts. Check portrait/landscape, small phone width, notch/safe area, keyboard, permissions, 30/60/120 camera FPS and mobile network switching. Mongo integration must be verified against your own test database, then inspect persisted accounts after restart. See TEST-RESULTS.txt for tests actually run in the creation environment. Only static CSS layout checks in Chromium were performed; a built React UI, camera hardware, Android/iOS and Atlas have not been verified here.

## V9 changes / วิธีใช้งาน

- ทั้งเว็บใช้แนวนอน: แสดงหน้าขอหมุนเมื่ออยู่แนวตั้ง ปุ่มเต็มจอจะขอ Fullscreen API และ landscape lock เมื่อเบราว์เซอร์รองรับ หาก iOS หรือระบบปฏิบัติการไม่อนุญาต ให้หมุนเครื่องเองและปิด orientation lock ของเครื่อง ไม่มีการหมุนภาพด้วย CSS เพื่อหลอกทิศทางกล้อง
- เลือก AR CAMERA, เพิ่มเพื่อนและตอบรับหรือเข้าห้องด้วยรหัส, เปิด GPS ทั้งสองฝ่าย, รับคำเชิญ, กดยืนยันเปิดกล้องหลังและเต็มจอ แล้วกดพร้อมทั้งสองเครื่อง ใช้พื้นที่ส่วนตัวที่ตกลงกันและป้ายเป้าหมายเกมบนขาตั้ง ไม่เล็งหรือไล่ตามบุคคลจริง ภาพเป็นกล้องจริงในเครื่อง ไม่มีการส่งวิดีโอขึ้นเซิร์ฟเวอร์
- กล้องหลัง: `facingMode: {exact: 'environment'}` ในโหมด AR; ถ้าเบราว์เซอร์แจ้งว่าเป็นกล้องอื่นหรือยืนยันกล้องหลังไม่ได้ ให้ปฏิเสธ ไม่ fallback ไปกล้องหน้า. การเปลี่ยนคุณภาพ/FPS จะเปิดกล้องใหม่ชั่วคราว; ไม่รับประกัน 120 FPS, latency หรือการกินแบตเตอรี่. กล้องหยุดเมื่อหมุนแนวตั้ง/ออกจากหน้า/เบื้องหลัง; เวลาแข่งขันยังเดินบนเซิร์ฟเวอร์
- เวลารอบ AR คือ 300 วินาที (05:00) หลัง countdown 10 วินาที; HUD แสดงตัวจับเวลากลางด้านบน. การจบเกมก่อนครบเวลาเป็นไปตามกติกาเดิม
- Settings > ภาพ: ขนาดเป้ากลางจอ 40–250% (เปลี่ยนเฉพาะการแสดงผล ไม่เปลี่ยนกติกาการตรวจเป้าหมาย), คุณภาพ 4 ระดับ, 30/60/120 FPS เป้าหมาย, FPS ที่วัดได้. ค่าเดิมยังเก็บใน LocalStorage. Settings > จัดปุ่ม: ปรับตำแหน่ง X/Y และขนาด 60–200% ของ 10 ปุ่ม (AK, M4, มีดเสมือน, รีโหลด, ยิง, เกราะ, กล้อง, ตั้งค่า, เต็มจอ, ออกจากเกม) ขอบเขตถูกจำกัดในพื้นที่ปลอดภัย ปุ่มที่ลากเองยังสามารถทับกันได้ ให้เลือกคืนค่าเริ่มต้นใน Settings หากจัดไม่ถนัด
- โปรไฟล์: คลิกรูปหรือชื่อใน Lobby/Friends; อัปโหลดจากเครื่อง (JPEG/PNG/WebP/ภาพอื่นที่ browser อ่านได้) ย่อเป็น JPEG 160x160 ไม่เกิน 24 KiB ก่อนส่ง; ลบหรือเปลี่ยนได้; ไม่มีการบันทึกภาพกล้อง. โปรไฟล์สถิติเห็นได้เมื่อเข้าสู่ระบบ; ประวัติ 20 นัดล่าสุดเฉพาะเจ้าของและเพื่อนที่ตอบรับแล้ว ประวัติย้อนหลังจะเริ่มสะสมจาก V9 เท่านั้น ไม่สร้างประวัติปลอมจากสถิติเก่า
- โหมดเป้ากราฟิกเดิม (Time Attack, Survival, Challenge, Training) ยังคงเป็นตัวเลือกแยก ไม่ใช่ฉากแทนโหมด AR. ระบบ AR ไม่ตรวจจับร่างกายหรือกำหนดจุดยิงบนคนจริง; ใช้ป้ายเกมเท่านั้น
- รูปและประวัติเพิ่มขนาด Mongo snapshot; ใช้สำหรับกลุ่มทดสอบขนาดเล็กเท่านั้น MongoDB จำกัดเอกสาร 16MB ควรย้ายไป schema แยก users/matches/avatar ก่อนขยายผู้เล่นจำนวนมาก. ไม่เก็บ session/ห้องปัจจุบันข้าม server restart

### Acceptance checklist on your Render deployment
1. `npm install`, `npm test` (including real ws test), `npm run build`; confirm all succeed.
2. Open same HTTPS URL on two phones; register unique names; verify LIVE / WS; add friend and accept; test avatar upload and profile permissions.
3. Rotate both devices to landscape, grant camera and GPS, enter AR room and confirm rear camera. Verify actual view changes when device is turned (no synthetic environment), timer 05:00 and countdown 10 seconds. Use only fixed game markers in the private agreed space.
4. Test UI at landscape on actual small iPhone/Android, safe area/notch, browser bar, 30/60/120 FPS measured results, button size extremes, setting dialog scroll; test camera permission denial and return to portrait.
5. Disconnect network briefly, reconnect and verify same room and authoritative state. Finish a match; check XP and history both accounts; restart server and verify Mongo data.
6. Do not expose the service publicly until this checklist and security review pass.
"# cam-battle-v9" 
"# cam-battle-v9" 
