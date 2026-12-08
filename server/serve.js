import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createApp } from './app.js';

// Production entry point: one process serves the built frontend (web/dist) and the
// API on the same origin, so the owner session cookie stays first-party — the same
// reason the dev stack runs the API and Vite together in one container.
const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(here, '..', 'web', 'dist');
const indexFile = path.join(dist, 'index.html');

const app = createApp();

// redirect:false matters — web/public/plan/ holds the plan photos, and without it
// express.static would 301 /plan to /plan/ before the app shell ever sees the route.
app.use(express.static(dist, { index: false, redirect: false, maxAge: '1h' }));

// Client-side routes (/plan, /login, /hikes/:id) fall back to the app shell.
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(indexFile);
});

const PORT = Number(process.env.PORT || 3000);
app.listen(PORT, '0.0.0.0', () => {
  console.log(`trail journal listening on http://0.0.0.0:${PORT}`);
});
