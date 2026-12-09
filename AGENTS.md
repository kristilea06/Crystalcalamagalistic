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
- Every persisted document goes through `server/blobs.js`: Cloudflare R2 when `R2_ACCOUNT_ID`,
  `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` and `R2_BUCKET` are set, otherwise the data
  directory (the `app-data` volume, `/app/data`). Hikes seed with three examples the first time
  either backend is empty; deleting a local volume resets the journal (destructive).
- `server/blobs.js` signs S3 requests with hand-rolled SigV4 over `fetch` — no SDK, in keeping
  with the repo's no-extra-dependencies line. R2's region is `auto`; `R2_REGION` overrides it for
  other S3 implementations. Object keys are prefixed by `R2_PREFIX` (default `journal`), so one
  bucket can hold more than one journal. Dev and the tests deliberately run without R2, so they
  never touch a real bucket.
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

## Routes, itinerary and the home page

Hikes carry three fields beyond the basics: `description`, `itinerary`
(`[{time, name, note}]`) and `route` (`{points: [[lat, lng]], distanceKm, ascentM,
sourcePoints}`). The owner attaches a `.gpx` in the form; the browser sends its raw text as
`routeGpx` and `server/gpx.js` parses it into the stored route (sampled to 500 points), so
the map only ever draws server-derived coordinates — a client-supplied `route` is ignored.
`express.json({ limit: '8mb' })` exists for that track text; keep the 6 MB `routeGpx` cap in
`parseHike` consistent with it.

The home page (`web/src/pages/JournalPage.jsx`) features the newest hike — description,
route map, itinerary timeline and stats — with the full list below. Leaflet (`RouteMap.jsx`)
is used directly, not react-leaflet, and draws `circleMarker`s so no marker image assets are
needed. The route is a polyline over OpenStreetMap tiles, so a browser without network still
shows the track on the plain map background. The detail page reuses the same components.
Entries with no route (all three seeds predate this on an existing data volume) render
without a map; the featured card offers the owner an "upload a GPX track" link instead.
`server/seed.js` fixtures already include description, itinerary and a sample route, so a
fresh volume shows the full home page.

## Look and feel

The interface is an editorial monograph: Cormorant Garamond for body copy, Playfair Display for
headings and numbers, IBM Plex Mono for every label. The palette (`--paper`, `--ink`, `--brass`,
`--moss`, `--paper-tint`, `--line`) lives in `:root` in `web/src/styles.css`; the fonts load from
Google Fonts in `web/index.html`. `web/src/feature.css` holds the journal-specific sections
(cover, featured intro, framed map, numbered entry rows, moss totals band, detail prose blocks).
Rules are hairline, corners are square, and panels are flat — add new UI inside that system
rather than reintroducing rounded cards or drop shadows.

## Trip plan ("field book") and field notes

`/plan` is a standalone editorial trip plan — cover, why-this-trip, three-day itinerary with
meals, grocery list with totals, kitchen prep, weighted gear list, solo safety and epilogue.
`/plan/edit` is the owner-only editor for the same document.

- Data lives in the `app-data` volume: `plan.json` (`{plan}`) and `plan-notes.json` (`{notes}`).
  Both are seeded lazily from `defaultPlan()` in `server/plan.js` when the file is missing.
- `PUT /api/plan` is owner-only and rebuilds the document from validated fields in
  `parsePlan()`; a client-supplied `heroImage` or day image is ignored. Pairs carry their key
  name — meals/totals/extras/weights use `{label, value}`, gear/kitchen/grocery items use
  `{name, value}` — so `parsePlan` passes the right `nameKey` to `pairs()`. Getting that wrong
  silently renames fields and React starts warning about keys.
- Field notes are public by design: `POST /api/plan/notes` needs no session (20 notes / 10 min
  per IP, name optional, body ≤ 500 chars). Only the owner can `DELETE /api/plan/notes/:id`.
- Photos live in `web/public/plan/` and are never edited from the app. The shared source page
  this feature came from used mismatched stock photography (wine bars, an urban canal) in the
  why/gear/epilogue slots, so only the genuine forest photo ships; those slots render without a
  figure when `image` is empty.
- To reset the plan to the seed (destroys owner edits), delete `data/plan.json` and restart the
  service — the in-process cache is only populated on first read.

## Broadcasts

`/broadcasts` is the public listening page: the owner posts an audio recording, anyone with the
link can play or download it. Records live in `broadcasts.json`, the audio itself in
`data/broadcasts/<id>.<ext>` — both inside the `app-data` volume, so a deploy needs the volume
mounted at `/app/data` or the recordings vanish with the container.

- The upload is the **raw request body** (`express.raw`, 50 MB cap) with `title`, `date`, `note`
  and `name` in the query string — no multipart parser and no extra dependency. `resolveAudioType`
  whitelists the mime type and falls back to the filename extension, because some browsers send
  `application/octet-stream` for a picked file.
- `GET /api/broadcasts/:id/audio` goes through `sendStoredAudio()` in `server/blobs.js`:
  `res.sendFile` on the local backend, or a signed GET on the bucket with the browser's Range
  header passed through, so listeners can scrub either way. Deleting a broadcast removes the
  stored object too.
- A broadcast is either an uploaded audio file or a Loom/YouTube link. `POST /api/broadcasts/link`
  takes JSON `{title, date, note, url}`, and `parseVideoLink()` keeps only the provider and video
  id, so the page embeds `loom.com/embed/<id>` or `youtube.com/embed/<id>` and stores no
  client-supplied URL. Link records carry `source: 'loom' | 'youtube'` and `video: {id, url}` with
  no `audio`, so `withAudioUrl` leaves them alone, `/audio` answers 404 and `removeBroadcast` has
  no file to unlink. There is no Loom OAuth integration — linking that account would need a
  developer app and its credentials. YouTube does have one; see below.
- Owner-only: `POST` and `DELETE /api/broadcasts`. Listing and playback are public.
- The home page carries a link band to `/broadcasts` (`BroadcastBand.jsx`), and the header nav
  links it on every page.

## YouTube channel link

The owner can link their own YouTube channel so `/broadcasts` lists its uploads instead of
pasting links one at a time. Everything runs server-side (`server/youtube.js`): the browser
never sees the client secret or the refresh token.

- Needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the dashboard secrets. Without them
  `GET /api/auth/google` answers 503 and the panel says so; the page still works.
- Scope is `youtube.readonly`, with `access_type=offline` and `prompt=consent` so Google
  returns a refresh token. Tokens and the channel live in `youtube.json` in the `app-data`
  volume; unlinking deletes it and leaves posted broadcasts alone.
- Redirect URI: `GOOGLE_REDIRECT_URI` if set, else derived per request. In the Base44 preview
  the request arrives on the sandbox's internal host, so under `BASE44_PREVIEW_MODE=1` it is
  derived from `BASE44_PUBLIC_HOST_SUFFIX` instead. The owner-only panel prints the exact URI
  to register on the OAuth client; Google matches it byte for byte, and the preview suffix
  changes whenever the sandbox is recreated.
- The OAuth `state` is signed with the session key and compared against a cookie, and both
  `/api/auth/google` and the callback sit behind `requireOwner`.

## Production / deploy

`server/serve.js` is the production entry (`npm start`, `Dockerfile`, `render.yaml`): one Express
process serves the built frontend from `web/dist` and the API on `$PORT`. `npm run build` is plain
`vite build` and outputs `web/dist` (gitignored). Keep the dev stack as the way to edit — the image
is for deployment only.

- `express.static` runs with `redirect: false` on purpose: `web/public/plan/` holds the plan photos,
  so a directory redirect would turn the `/plan` route into a 301 to `/plan/` before the app shell
  sees it.
- Without `R2_*` configured the journal data lives at `/app/data`, so a deploy needs a volume
  mounted there or every hike is lost on restart. With R2 configured the machine holds nothing
  and can be rebuilt at any time.
- `docker-compose.tunnel.yml` publishes that image on a domain through Cloudflare Tunnel
  (`cloudflared` dials out, no inbound port). `scripts/cloudflare-tunnel.mjs` creates the tunnel,
  its ingress to `http://app:3000` and the proxied DNS record, and writes the connector token to
  the gitignored `.env.cloudflare`. It must run on the deploy machine — the token is never
  printed. `trust proxy` is already `1`, which the `Secure` cookie and the derived OAuth
  redirect URI depend on behind the tunnel.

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
