# CAM//BATTLE V10 — Split Frontend / Backend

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
