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

Hikes are stored as JSON in the `app-data` volume (`/app/data/hikes.json`) and seeded with
three example entries the first time the app starts.

Broadcasts (`/broadcasts`) are audio recordings the owner posts for anyone to listen to: the
metadata lives in `/app/data/broadcasts.json` and the audio files in `/app/data/broadcasts/`, so
a deploy must mount the same volume or the recordings are lost on restart.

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
   `OWNER_PASSWORD`, `SESSION_SECRET` and Google credentials the journal uses elsewhere.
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

Both `.env.tunnel` and `.env.cloudflare` are gitignored; keep them on the machine. The data
still lives in the `trail-data` volume (`/app/data`), so back that volume up. `express` already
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
