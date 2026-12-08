# V33 — Admin panel + real MongoDB

## Run (real MongoDB, no fake env)
- `docker compose -f compose.local.yaml up -d --build` → game `http://localhost:8080`, admin `http://localhost:8080/admin`
- Or: `npm install && npm run build`, have a mongod (or Atlas) and put `MONGODB_URI` in `.env` (auto-loaded), then `npm start`.
- No URI → connects to `mongodb://127.0.0.1:27017`. If it can't connect the server exits with a clear error (it never silently falls back to a file).

## Admin login
`/admin` — first run seeds `admin_nawapol / nawapoltest` (stored hashed in the `admins` collection). **Change it in "บัญชีแอดมิน".**

## What the admin can do (all validated, live, saved to MongoDB, audited)
Weapons add/edit/delete (damage, fire rate, mag, reserve, reload, price coins/diamonds, image, on/off) · Skins/stickers/themes CRUD (coin or diamond price) · Rules & rewards · AR Duel numbers · Arcade target scores · XP · Players (search, edit coins/diamonds/XP/stats, grant, owned weapons, ban/unban, kick, reset password, delete) · Export/import/reset config · Audit log.

## MongoDB collections
`users`, `friends`, `config` (_id `game`), `admins`, `audit`. Old single-document `game_state` data is imported automatically once.
Keep ONE server instance (matches live in memory).

## Client changes
Shop sells admin-created guns (`/api/weapon-buy`); team lobby lists owned guns; held-gun 3D model off (`src/features.js` → `HELD_GUN`); `src/fs-fit.css` fixes landscape edge/safe-area overflow.
Note: the in-match quick slots stay AK/M4 — edit those two weapons in admin to re-skin/re-balance them.

## "Backend ไม่ได้เปิดโหมดแยก Frontend (FRONTEND_ORIGIN)"
Cause: the web build had `VITE_API_URL` set but the server runs all-in-one. V33 now ignores a VITE_API_URL equal to the page origin and auto-falls back to same-origin cookies. For a true split deploy set `FRONTEND_ORIGIN` + `BACKEND_ONLY=1` on the backend and `VITE_API_URL` on the frontend build. Always `npm run build` again after changing it.
