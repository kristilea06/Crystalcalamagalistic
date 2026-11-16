# Trail Journal — working notes

## How the app runs here

One compose service (`app`, `node:22`) runs two processes, wired by `scripts/dev.mjs`:

- Express API on `API_PORT=8000` (`server/`)
- Vite dev server on **host port 3000** (`web/`), proxying `/api` to `127.0.0.1:8000`

Both live in one container so the browser only ever talks to a single origin. That matters:
the owner session is an `HttpOnly` same-site cookie (`trail_owner`), and splitting the API
onto its own public port would make it cross-site and drop the session.

## Gotchas

- `scripts/install-if-needed.sh` is invoked through `sh` in compose; the executable bit is
  not reliable across checkouts.
- Dependencies live in the `app-node-modules` volume and are re-synced from
  `package-lock.json` on startup (sha marker in `node_modules/.base44-lock`). The sandbox
  host has no Node, so regenerate the lockfile in a container:
  `docker run --rm -v "$PWD":/app -w /app node:22 npm install --package-lock-only`.
- Hikes persist in the `app-data` volume as `/app/data/hikes.json`, seeded with three
  example entries on first boot. Deleting the volume resets the journal (destructive).
- Secrets (`OWNER_PASSWORD`, `SESSION_SECRET`) arrive at `/run/base44/app.env`, read after
  `.env.base44-defaults` so dashboard values win. Never restart/`up` for a secret change —
  the platform recreates the service. Placeholders in `.env.base44-defaults` only exist so
  a fresh checkout boots.

## Owner-only writes

`requireOwner` guards `POST/PUT/DELETE /api/hikes` in `server/app.js` and returns 401
without a valid signed cookie. The UI hides the forms for visitors, but the API check is
the actual boundary — keep it there.

The session signature is keyed by `SESSION_SECRET` **and** `OWNER_PASSWORD`
(`signingKey()` in `server/auth.js`), so changing either one signs every owner out and a
cookie is only valid for the current password. Login itself is constant-time against the
password and throttled (10 tries / 10 min per IP); with no `OWNER_PASSWORD` set it answers
503 rather than silently locking the owner out. Hike payloads are re-built from validated
fields only, so clients cannot inject `id`, `createdAt` or other stored properties.

## Tests

`server/app.js` exports `createApp()` (no listener); `server/index.js` only listens. That
split is what lets the integration suite boot the real app on an ephemeral port with a
temp `DATA_DIR`. Run it in the container:

```bash
docker compose -f docker-compose.base44.yml exec -T app npm test
```

`node --test test/` (a bare directory) fails on Node 22 here — the script uses the glob
`"test/**/*.test.js"`. The suite sets `SESSION_SECRET`/`OWNER_PASSWORD` itself and mutates
`process.env.OWNER_PASSWORD` for the rotation and fail-closed cases, so tests run serially.

## Verifying

- Health: `curl -s localhost:3000/api/health`, page: `curl -s localhost:3000/ | head`
- Anonymous write must fail:
  `curl -o /dev/null -w "%{http_code}" -X POST -H 'Content-Type: application/json' -d '{}' localhost:3000/api/hikes` → 401
- Container health (probes both processes): `docker compose -f docker-compose.base44.yml ps`,
  or `docker compose -f docker-compose.base44.yml exec -T app node scripts/healthcheck.mjs`
- Owner login cannot be scripted without the owner password; to exercise the write path,
  start a throwaway API on another port with overridden `OWNER_PASSWORD`, `SESSION_SECRET`,
  `API_PORT` and `DATA_DIR=/tmp/...` inside the container, then create/update/delete and
  stop it. Never point that test at the real `DATA_DIR`.
