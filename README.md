# Trail Journal

A shared hike journal. Anyone with the link can read every entry (distance, climb, time on
trail, field notes); only the owner can sign in and add, edit or delete hikes.

## Run it

```bash
docker compose -f docker-compose.base44.yml up -d --build
```

The app is served on <http://localhost:3000>. It runs the Express API and the Vite dev
server in one container so the browser talks to a single origin.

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
