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
