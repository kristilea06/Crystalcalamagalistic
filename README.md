# Trail Journal

A shared hike journal. Anyone with the link can read every entry (distance, climb, time on
trail, field notes); only the owner can sign in and add, edit or delete hikes.

The home page features the newest hike — description, route map drawn from an uploaded GPX
track, timed itinerary and stats — with the full journal listed below. Entry pages repeat the
map and itinerary. Attach a `.gpx` file and add itinerary stops in the hike form; entries
created before those fields existed render without a map until you add one.

## Run it

```bash
docker compose -f docker-compose.base44.yml up -d --build
```

The app is served on <http://localhost:3000>. It runs the Express API and the Vite dev
server in one container so the browser talks to a single origin.

## Tests

```bash
docker compose -f docker-compose.base44.yml exec -T app npm test
```

Integration tests boot the real API on an ephemeral port against a temporary data directory
and cover the create/update/delete endpoints: anonymous callers, forged and tampered cookies,
wrong passwords, the owner's successful writes, logout, password rotation and the
fail-closed case with no owner password configured.

## Owner access

Sign in at `/login` with the owner password.

- Development default: `trailowner`, from `.env.base44-defaults`.
- Real value: set `OWNER_PASSWORD` in the dashboard Secrets. It is delivered at
  `/run/base44/app.env`, which compose reads after the defaults file, so the dashboard
  value always wins.

The session cookie is signed with `SESSION_SECRET` (development fallback also in
`.env.base44-defaults`).

## Data

Everything the journal must not lose goes through `server/blobs.js`, which has two backends:

- **Cloudflare R2** when `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` and
  `R2_BUCKET` are set. The bucket holds `journal/hikes.json`, `journal/plan.json`,
  `journal/plan-notes.json`, `journal/broadcasts.json`, `journal/broadcasts/<id>.<ext>` and
  `journal/youtube.json` (the owner's Google tokens). Nothing is written to the machine, so it
  can be rebuilt at any time. Recordings are streamed from the bucket with the browser's Range
  header passed through, so scrubbing still works.
- **The data directory** (`/app/data`, the `app-data` volume) when those are not set — what the
  dev stack and the tests use.

Hikes are seeded with three example entries the first time either backend is empty, and the
field book and its notes seed themselves the same way. The R2 keys are ordinary S3 credentials
for one bucket: create them under R2 → Manage API Tokens with object read/write on that bucket
only. The request signing is hand-rolled SigV4 in `server/blobs.js` (no SDK); R2's region is
`auto` unless `R2_REGION` says otherwise.

## Putting it on a public link

The compose file above is the development stack. To share the journal with a real URL, deploy
the production image, which builds the frontend once and serves it and the API from a single
Express process (`server/serve.js`) on `$PORT`:

```bash
docker build -t trail-journal .
docker run -p 3000:3000 -v trail-data:/app/data \
  -e OWNER_PASSWORD='…' -e SESSION_SECRET='…' trail-journal
```

Render is wired up in `render.yaml`: New → Blueprint, pick this repository, and it creates the
web service, the `/app/data` disk and both secrets (it asks for `OWNER_PASSWORD` and generates
`SESSION_SECRET`). The disk needs a paid instance type — on a free instance the container has
no persistent storage and every posted hike disappears on restart. Any other Docker host works
the same way: build `Dockerfile`, expose the port, mount a volume at `/app/data`, set
`OWNER_PASSWORD` and `SESSION_SECRET`.

### Your own domain, no open ports (Cloudflare Tunnel)

`cloudflared` runs next to the app on the same machine and dials out to Cloudflare, which
serves the journal on your domain over HTTPS. Nothing is exposed on the host's network and it
needs no public IP. `docker-compose.tunnel.yml` is that stack: the production image plus the
connector, sharing the `trail-data` volume.

1. On the machine, copy `.env.tunnel.example` to `.env.tunnel` and fill in the same
   `OWNER_PASSWORD`, `SESSION_SECRET` and Google credentials the journal uses elsewhere, plus
   the `R2_*` values for the bucket that holds the data (see [Data](#data)).
2. Create the tunnel and its DNS record once, from that machine:

   ```bash
   CLOUDFLARE_API_TOKEN='…' CLOUDFLARE_ACCOUNT_ID='…' \
     node scripts/cloudflare-tunnel.mjs trail.example.com
   ```

   The script creates (or reuses) a tunnel named `trail-journal`, routes that hostname to
   `http://app:3000`, adds the proxied `CNAME` in the zone that covers the name, and writes
   the connector token to `.env.cloudflare` — it is never printed. The API token needs
   *Account → Cloudflare Tunnel → Edit* plus, on the zone, *DNS → Edit* and *Zone → Read*.
3. Start the stack: `docker compose -f docker-compose.tunnel.yml up -d --build`.
4. Open `https://trail.example.com`, then add
   `https://trail.example.com/api/auth/google/callback` to the Google OAuth client so the
   YouTube link can come back from Google.

Both `.env.tunnel` and `.env.cloudflare` are gitignored; keep them on the machine. With the
`R2_*` values set the volume holds nothing and the journal survives the machine being rebuilt;
without them the data is in the `trail-data` volume, so back that volume up. `express` already
trusts one proxy hop (`app.set('trust proxy', 1)`), which is what keeps the owner cookie
`Secure` and the OAuth redirect URI `https` behind the tunnel.

To create the tunnel in the dashboard instead, add a public hostname for `app:3000`, put its
connector token in `.env.cloudflare` as `TUNNEL_TOKEN=…`, and skip step 2.

Once it is live, the home page and `/plan` are readable by anyone with the link; only the owner
password can post.

---

# Crystalcalamagalistic

The sections below document the standalone static dashboard prototype that also lives at the
repository root as `index.html`. It is a separate demo, not part of the Trail Journal app, and
the app never serves it.

A static HTML dashboard prototype for Cloudflare Pages.

## Deploy with Cloudflare Pages

1. In Cloudflare, open **Workers & Pages** and create a **Pages** project connected to this GitHub repository.
2. Select the `main` branch.
3. For this plain HTML site, choose **None** for the framework preset, leave the build command empty, and set the build output directory to `.` (the repository root).
4. Save and deploy. Cloudflare Pages will publish `index.html` and provide a `*.pages.dev` address.
5. To use a domain you own, open the Pages project’s **Custom domains** settings and add it there. Follow Cloudflare’s DNS prompts; do not share passwords or API tokens.

This is a front-end demo only. It does not connect to a backend or store user data. The other files in this repository are not required to render the website.
