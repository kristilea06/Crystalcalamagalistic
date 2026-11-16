import express from 'express';
import { randomUUID } from 'node:crypto';
import {
  COOKIE_NAME,
  SESSION_MAX_AGE_S,
  createSessionToken,
  isOwnerRequest,
  ownerCookie,
  ownerPasswordConfigured,
  ownerPasswordMatches,
} from './auth.js';
import { addHike, getHike, listHikes, removeHike, replaceHike } from './store.js';

// --- owner-only enforcement -------------------------------------------------

function requireOwner(req, res, next) {
  if (!isOwnerRequest(req)) {
    res.status(401).json({ error: 'Only the journal owner can change hikes.' });
    return;
  }
  next();
}

// --- validation -------------------------------------------------------------

const DIFFICULTIES = ['Easy', 'Moderate', 'Hard', 'Strenuous'];

function numberInRange(value, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max) return null;
  return number;
}

function parseHike(body) {
  const errors = {};
  const title = String(body?.title ?? '').trim();
  if (!title) errors.title = 'Give the hike a name.';
  else if (title.length > 120) errors.title = 'Keep the name under 120 characters.';

  const date = String(body?.date ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
    errors.date = 'Pick the date you hiked.';
  }

  const location = String(body?.location ?? '').trim();
  if (location.length > 120) errors.location = 'Keep the location under 120 characters.';

  const distanceKm = numberInRange(body?.distanceKm, 0, 1000);
  if (distanceKm === null) errors.distanceKm = 'Distance must be between 0 and 1000 km.';

  const elevationGainM = numberInRange(body?.elevationGainM, 0, 20000);
  if (elevationGainM === null) errors.elevationGainM = 'Elevation gain must be between 0 and 20000 m.';

  const durationMin = Math.round(numberInRange(body?.durationMin, 0, 100000) ?? NaN);
  if (!Number.isFinite(durationMin)) errors.durationMin = 'Duration must be a number of minutes.';

  const difficulty = DIFFICULTIES.includes(body?.difficulty) ? body.difficulty : null;
  if (!difficulty) errors.difficulty = 'Choose a difficulty.';

  const notes = String(body?.notes ?? '').trim();
  if (notes.length > 2000) errors.notes = 'Keep notes under 2000 characters.';

  if (Object.keys(errors).length > 0) return { errors };

  return {
    value: { title, date, location, distanceKm, elevationGainM, durationMin, difficulty, notes },
  };
}

// --- app --------------------------------------------------------------------

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Small in-memory throttle so the owner password cannot be guessed in bulk.
  const attempts = new Map();
  const WINDOW_MS = 10 * 60 * 1000;
  const MAX_ATTEMPTS = 10;

  function tooManyAttempts(ip) {
    const entry = attempts.get(ip);
    if (!entry || entry.resetAt < Date.now()) return false;
    return entry.count >= MAX_ATTEMPTS;
  }

  function recordAttempt(ip) {
    const entry = attempts.get(ip);
    if (!entry || entry.resetAt < Date.now()) {
      attempts.set(ip, { count: 1, resetAt: Date.now() + WINDOW_MS });
    } else {
      entry.count += 1;
    }
  }

  app.get('/api/health', (req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/auth/session', (req, res) => {
    res.json({ owner: isOwnerRequest(req) });
  });

  app.post('/api/auth/login', (req, res) => {
    // Fail loudly instead of silently locking the owner out of their own journal.
    if (!ownerPasswordConfigured()) {
      res.status(503).json({ error: 'No owner password is configured for this journal yet.' });
      return;
    }

    const ip = req.ip || 'unknown';
    if (tooManyAttempts(ip)) {
      res.status(429).json({ error: 'Too many attempts. Try again in a few minutes.' });
      return;
    }

    if (!ownerPasswordMatches(req.body?.password)) {
      recordAttempt(ip);
      res.status(401).json({ error: 'That password does not match the journal owner.' });
      return;
    }

    attempts.delete(ip);
    res.setHeader('Set-Cookie', ownerCookie(req, createSessionToken(), SESSION_MAX_AGE_S));
    res.json({ owner: true });
  });

  app.post('/api/auth/logout', (req, res) => {
    res.setHeader('Set-Cookie', ownerCookie(req, '', 0));
    res.json({ owner: false });
  });

  app.get('/api/hikes', async (req, res) => {
    const hikes = await listHikes();
    const sorted = [...hikes].sort((a, b) => {
      if (a.date === b.date) return String(b.createdAt).localeCompare(String(a.createdAt));
      return a.date < b.date ? 1 : -1;
    });
    res.json({ hikes: sorted });
  });

  app.get('/api/hikes/:id', async (req, res) => {
    const hike = await getHike(req.params.id);
    if (!hike) {
      res.status(404).json({ error: 'That hike is not in the journal.' });
      return;
    }
    res.json({ hike });
  });

  app.post('/api/hikes', requireOwner, async (req, res) => {
    const parsed = parseHike(req.body);
    if (parsed.errors) {
      res.status(400).json({ error: 'Check the highlighted fields.', fields: parsed.errors });
      return;
    }
    const now = new Date().toISOString();
    const hike = { id: `h_${randomUUID()}`, ...parsed.value, createdAt: now, updatedAt: now };
    await addHike(hike);
    res.status(201).json({ hike });
  });

  app.put('/api/hikes/:id', requireOwner, async (req, res) => {
    const existing = await getHike(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'That hike is not in the journal.' });
      return;
    }
    const parsed = parseHike(req.body);
    if (parsed.errors) {
      res.status(400).json({ error: 'Check the highlighted fields.', fields: parsed.errors });
      return;
    }
    const hike = { ...existing, ...parsed.value, updatedAt: new Date().toISOString() };
    await replaceHike(req.params.id, hike);
    res.json({ hike });
  });

  app.delete('/api/hikes/:id', requireOwner, async (req, res) => {
    const removed = await removeHike(req.params.id);
    if (!removed) {
      res.status(404).json({ error: 'That hike is not in the journal.' });
      return;
    }
    res.json({ ok: true });
  });

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Not found.' });
  });

  return app;
}
