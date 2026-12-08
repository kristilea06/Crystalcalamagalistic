import express from 'express';
import { randomBytes, randomUUID } from 'node:crypto';
import {
  COOKIE_NAME,
  OAUTH_STATE_COOKIE,
  SESSION_MAX_AGE_S,
  createSessionToken,
  isOwnerRequest,
  ownerCookie,
  ownerPasswordConfigured,
  ownerPasswordMatches,
  readCookie,
  signValue,
  stateCookie,
  verifyValue,
} from './auth.js';
import { parseGpx } from './gpx.js';
import { parsePlan } from './plan.js';
import { MAX_AUDIO_BYTES, parseBroadcast, parseVideoLink, resolveAudioType } from './broadcasts.js';
import {
  buildAuthUrl,
  exchangeCode,
  fetchChannel,
  fetchUploads,
  fetchVideo,
  googleConfigured,
  redirectUriFor,
  refreshAccess,
} from './youtube.js';
import {
  addBroadcast,
  addHike,
  addPlanNote,
  audioPath,
  clearYouTube,
  getBroadcast,
  getHike,
  listBroadcasts,
  listHikes,
  listPlanNotes,
  readPlan,
  readYouTube,
  removeBroadcast,
  removeHike,
  removePlanNote,
  replaceHike,
  writeAudio,
  writePlan,
  writeYouTube,
} from './store.js';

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

  const description = String(body?.description ?? '').trim();
  if (description.length > 4000) errors.description = 'Keep the description under 4000 characters.';

  const itinerary = [];
  if (body?.itinerary !== undefined && body?.itinerary !== null) {
    if (!Array.isArray(body.itinerary)) {
      errors.itinerary = 'Send the itinerary as a list of stops.';
    } else if (body.itinerary.length > 30) {
      errors.itinerary = 'Keep the itinerary to 30 stops or fewer.';
    } else {
      body.itinerary.forEach((stop, index) => {
        const time = String(stop?.time ?? '').trim();
        const name = String(stop?.name ?? '').trim();
        const note = String(stop?.note ?? '').trim();
        if (!name) errors.itinerary = `Stop ${index + 1} needs a name.`;
        else if (name.length > 120) errors.itinerary = `Keep stop ${index + 1}'s name under 120 characters.`;
        else if (time.length > 40) errors.itinerary = `Keep stop ${index + 1}'s time short.`;
        else if (note.length > 300) errors.itinerary = `Keep stop ${index + 1}'s note under 300 characters.`;
        itinerary.push({ time, name, note });
      });
    }
  }

  // The route is rebuilt from the uploaded GPX, never taken from the request as-is.
  let route;
  if (typeof body?.routeGpx === 'string' && body.routeGpx.trim()) {
    if (body.routeGpx.length > 6_000_000) {
      errors.routeGpx = 'That track file is larger than 6 MB.';
    } else {
      const parsedRoute = parseGpx(body.routeGpx);
      if (parsedRoute.error) errors.routeGpx = parsedRoute.error;
      else route = parsedRoute;
    }
  }

  if (Object.keys(errors).length > 0) return { errors };

  return {
    value: {
      title,
      date,
      location,
      distanceKm,
      elevationGainM,
      durationMin,
      difficulty,
      description,
      notes,
      itinerary,
      ...(route ? { route } : {}),
    },
  };
}

// --- youtube channel link ---------------------------------------------------

// Access tokens last about an hour; the refresh token in the data volume mints new
// ones, so the owner links their channel once rather than after every restart.
async function youtubeAccessToken() {
  const tokens = await readYouTube();
  if (!tokens?.refreshToken) return null;

  const fresh =
    tokens.accessToken && tokens.expiresAt && Date.parse(tokens.expiresAt) - 60_000 > Date.now();
  if (fresh) return tokens.accessToken;

  const refreshed = await refreshAccess(tokens.refreshToken);
  await writeYouTube({ ...tokens, ...refreshed });
  return refreshed.accessToken;
}

// --- app --------------------------------------------------------------------

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  // Larger than a normal payload because a GPX track arrives as text in the body.
  app.use(express.json({ limit: '8mb' }));
  // Audio uploads are the raw body, parsed on that one route only.
  const rawAudio = express.raw({ type: ['audio/*', 'application/octet-stream'], limit: MAX_AUDIO_BYTES });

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

  // --- trip plan ------------------------------------------------------------

  app.get('/api/plan', async (req, res) => {
    const [plan, notes] = await Promise.all([readPlan(), listPlanNotes()]);
    res.json({ plan, notes });
  });

  app.put('/api/plan', requireOwner, async (req, res) => {
    const existing = await readPlan();
    const parsed = parsePlan(req.body, existing);
    if (parsed.errors) {
      res.status(400).json({ error: 'Check the highlighted fields.', fields: parsed.errors });
      return;
    }
    const plan = { ...parsed.value, updatedAt: new Date().toISOString() };
    await writePlan(plan);
    res.json({ plan });
  });

  // Anyone with the link can leave a field note; only the owner can remove one.
  const noteAttempts = new Map();
  const NOTE_WINDOW_MS = 10 * 60 * 1000;
  const NOTE_MAX = 20;

  app.post('/api/plan/notes', async (req, res) => {
    const ip = req.ip || 'unknown';
    const entry = noteAttempts.get(ip);
    const active = entry && entry.resetAt > Date.now() ? entry : { count: 0, resetAt: Date.now() + NOTE_WINDOW_MS };
    if (active.count >= NOTE_MAX) {
      res.status(429).json({ error: 'That is a lot of notes. Try again in a few minutes.' });
      return;
    }

    const name = String(req.body?.name ?? '').trim().slice(0, 60);
    const body = String(req.body?.body ?? '').trim();
    if (!body) {
      res.status(400).json({ error: 'Write a note before adding it.' });
      return;
    }
    if (body.length > 500) {
      res.status(400).json({ error: 'Keep notes under 500 characters.' });
      return;
    }

    noteAttempts.set(ip, { count: active.count + 1, resetAt: active.resetAt });
    const note = {
      id: `n_${randomUUID()}`,
      name: name || 'A visitor',
      body,
      createdAt: new Date().toISOString(),
    };
    await addPlanNote(note);
    res.status(201).json({ note });
  });

  app.delete('/api/plan/notes/:id', requireOwner, async (req, res) => {
    const removed = await removePlanNote(req.params.id);
    if (!removed) {
      res.status(404).json({ error: 'That note is no longer here.' });
      return;
    }
    res.json({ ok: true });
  });

  // --- broadcasts -----------------------------------------------------------

  function withAudioUrl(broadcast) {
    if (!broadcast.audio) return broadcast;
    return { ...broadcast, audioUrl: `/api/broadcasts/${broadcast.id}/audio` };
  }

  app.get('/api/broadcasts', async (req, res) => {
    const broadcasts = await listBroadcasts();
    const sorted = [...broadcasts].sort((a, b) => {
      if (a.date === b.date) return String(b.createdAt).localeCompare(String(a.createdAt));
      return a.date < b.date ? 1 : -1;
    });
    res.json({ broadcasts: sorted.map(withAudioUrl) });
  });

  // A Loom or YouTube share link posted instead of a file; the page embeds the player.
  app.post('/api/broadcasts/link', requireOwner, async (req, res) => {
    const link = parseVideoLink(req.body?.url);
    if (!link) {
      res.status(400).json({
        error: 'Paste a Loom share link or a YouTube video link.',
      });
      return;
    }

    const parsed = parseBroadcast(req.body);
    if (parsed.errors) {
      res.status(400).json({ error: 'Check the broadcast details.', fields: parsed.errors });
      return;
    }

    const broadcast = {
      id: `b_${randomUUID()}`,
      ...parsed.value,
      source: link.source,
      video: { id: link.id, url: link.url },
      createdAt: new Date().toISOString(),
    };
    await addBroadcast(broadcast);
    res.status(201).json({ broadcast });
  });

  // The recording is the raw request body; title, date and note ride in the query
  // string so no multipart parser (and no extra dependency) is needed.
  app.post('/api/broadcasts', requireOwner, rawAudio, async (req, res) => {
    const type = resolveAudioType(req.get('content-type'), req.query.name);
    if (!type) {
      res.status(400).json({
        error: 'Attach an audio file the browser can play — m4a, mp3, webm, ogg or wav.',
      });
      return;
    }

    const parsed = parseBroadcast(req.query);
    if (parsed.errors) {
      res.status(400).json({ error: 'Check the broadcast details.', fields: parsed.errors });
      return;
    }

    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      res.status(400).json({ error: 'The recording did not arrive — pick the file again.' });
      return;
    }

    const id = `b_${randomUUID()}`;
    const file = `${id}.${type.ext}`;
    await writeAudio(file, req.body);

    const broadcast = {
      id,
      ...parsed.value,
      audio: { file, mime: type.mime, bytes: req.body.length },
      createdAt: new Date().toISOString(),
    };
    await addBroadcast(broadcast);
    res.status(201).json({ broadcast: withAudioUrl(broadcast) });
  });

  // sendFile handles Range requests, so listeners can scrub through a recording.
  app.get('/api/broadcasts/:id/audio', async (req, res) => {
    const broadcast = await getBroadcast(req.params.id);
    if (!broadcast?.audio) {
      res.status(404).json({ error: 'That broadcast has no recording.' });
      return;
    }
    res.type(broadcast.audio.mime);
    res.sendFile(audioPath(broadcast.audio.file), (error) => {
      if (error && !res.headersSent) {
        res.status(404).json({ error: 'That recording is missing from the archive.' });
      }
    });
  });

  app.delete('/api/broadcasts/:id', requireOwner, async (req, res) => {
    const removed = await removeBroadcast(req.params.id);
    if (!removed) {
      res.status(404).json({ error: 'That broadcast is not posted.' });
      return;
    }
    res.json({ ok: true });
  });

  // --- youtube channel (the owner links their own account) -------------------

  app.get('/api/youtube', requireOwner, async (req, res) => {
    const tokens = await readYouTube();
    res.json({
      configured: googleConfigured(),
      connected: Boolean(tokens?.refreshToken),
      channel: tokens?.channel || null,
      // The exact URI Google must have on the OAuth client, so the owner can copy it
      // into the Cloud console instead of guessing what host they are on.
      redirectUri: googleConfigured() ? redirectUriFor(req) : null,
    });
  });

  // A full page navigation: the owner leaves for Google's consent screen.
  app.get('/api/auth/google', requireOwner, (req, res) => {
    if (!googleConfigured()) {
      res.status(503).json({ error: 'Google sign-in is not configured for this journal yet.' });
      return;
    }
    const state = signValue(randomBytes(18).toString('base64url'));
    res.setHeader('Set-Cookie', stateCookie(req, state, 600));
    res.redirect(buildAuthUrl({ redirectUri: redirectUriFor(req), state }));
  });

  app.get('/api/auth/google/callback', requireOwner, async (req, res) => {
    const fail = (reason) => {
      res.setHeader('Set-Cookie', stateCookie(req, '', 0));
      res.redirect(`/broadcasts?youtube=${reason}`);
    };

    // The signed state cookie must match the one Google echoed back, otherwise this
    // callback is a stranger's link and no tokens are stored.
    const expected = verifyValue(readCookie(req.headers.cookie, OAUTH_STATE_COOKIE));
    if (!expected || expected !== String(req.query.state || '')) {
      fail('error');
      return;
    }
    if (req.query.error) {
      fail('denied');
      return;
    }

    const code = String(req.query.code || '');
    if (!code) {
      fail('error');
      return;
    }

    try {
      const exchanged = await exchangeCode({ code, redirectUri: redirectUriFor(req) });
      if (!exchanged.refreshToken) {
        fail('error');
        return;
      }
      const channel = await fetchChannel(exchanged.accessToken);
      if (!channel) {
        fail('nochannel');
        return;
      }
      await writeYouTube({ ...exchanged, channel, connectedAt: new Date().toISOString() });
      res.setHeader('Set-Cookie', stateCookie(req, '', 0));
      res.redirect('/broadcasts?youtube=connected');
    } catch (error) {
      console.error('Linking the YouTube channel failed:', error.message);
      fail('error');
    }
  });

  app.get('/api/youtube/videos', requireOwner, async (req, res) => {
    try {
      const tokens = await readYouTube();
      const accessToken = await youtubeAccessToken();
      if (!accessToken) {
        res.status(409).json({ error: 'Connect a YouTube channel first.' });
        return;
      }
      const videos = tokens.channel?.uploads ? await fetchUploads(accessToken, tokens.channel.uploads) : [];
      res.json({ videos });
    } catch (error) {
      console.error('Listing the channel videos failed:', error.message);
      res.status(502).json({ error: 'YouTube did not answer. Try again in a minute.' });
    }
  });

  // Posting a channel video reuses the broadcast archive; the title and date come from
  // YouTube, so a client cannot relabel a video it does not own.
  app.post('/api/youtube/broadcasts', requireOwner, async (req, res) => {
    const videoId = String(req.body?.videoId ?? '').trim();
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) {
      res.status(400).json({ error: 'Pick a video from the linked channel.' });
      return;
    }

    const note = String(req.body?.note ?? '').trim();
    if (note.length > 600) {
      res.status(400).json({ error: 'Keep the note under 600 characters.' });
      return;
    }

    try {
      const tokens = await readYouTube();
      const accessToken = await youtubeAccessToken();
      if (!accessToken) {
        res.status(409).json({ error: 'Connect a YouTube channel first.' });
        return;
      }

      const video = await fetchVideo(accessToken, videoId);
      if (!video || (tokens.channel?.id && video.channelId !== tokens.channel.id)) {
        res.status(404).json({ error: 'That video is not on the linked channel.' });
        return;
      }

      const broadcast = {
        id: `b_${randomUUID()}`,
        title: video.title,
        date: (video.publishedAt || new Date().toISOString()).slice(0, 10),
        note,
        source: 'youtube',
        video: { id: video.id, url: `https://www.youtube.com/watch?v=${video.id}` },
        createdAt: new Date().toISOString(),
      };
      await addBroadcast(broadcast);
      res.status(201).json({ broadcast });
    } catch (error) {
      console.error('Posting the channel video failed:', error.message);
      res.status(502).json({ error: 'YouTube did not answer. Try again in a minute.' });
    }
  });

  app.delete('/api/youtube', requireOwner, async (req, res) => {
    await clearYouTube();
    res.json({ ok: true });
  });

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Not found.' });
  });

  return app;
}
