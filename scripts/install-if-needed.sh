#!/bin/sh
# Dependencies live in a Docker volume, so sync them from the lockfile on startup
# whenever the lockfile changed (and skip the install on plain restarts).
set -eu
cd /app

if [ ! -f package-lock.json ]; then
  echo "no package-lock.json found; running npm install"
  npm install --no-audit --no-fund
  exit 0
fi

want="$(sha1sum package-lock.json | cut -d' ' -f1)"
have=""
if [ -f node_modules/.base44-lock ]; then
  have="$(cat node_modules/.base44-lock)"
fi

if [ "$want" != "$have" ]; then
  echo "syncing dependencies from package-lock.json"
  npm ci --no-audit --no-fund
  printf '%s' "$want" > node_modules/.base44-lock
else
  echo "dependencies up to date"
fi
