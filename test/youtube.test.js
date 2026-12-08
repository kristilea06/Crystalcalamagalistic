import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';

// Configure the app before importing it: store.js reads DATA_DIR at module load.
const OWNER_PASSWORD = 'integration-owner-pass';
process.env.SESSION_SECRET = 'integration-session-secret';
process.env.OWNER_PASSWORD = OWNER_PASSWORD;
process.env.DATA_DIR = await mkdtemp(path.join(tmpdir(), 'trail-youtube-test-'));
delete process.env.GOOGLE_CLIENT_ID;
delete process.env.GOOGLE_CLIENT_SECRET;
delete process.env.GOOGLE_REDIRECT_URI;
// The sandbox exports these, and they change the redirect URI the flow derives.
delete process.env.BASE44_PREVIEW_MODE;
delete process.env.BASE44_PUBLIC_HOST_SUFFIX;

const { createApp } = await import('../server/app.js');

let server;
let base;

before(async () => {
  server = createApp().listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await rm(process.env.DATA_DIR, { recursive: true, force: true });
});

async function request(pathname, { method = 'GET', body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;

  const response = await fetch(`${base}${pathname}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'manual',
  });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  return { status: response.status, data, response };
}

function setCookies(response) {
  return response.headers.getSetCookie?.() || [];
}

function sessionCookie(response) {
  const setCookie = setCookies(response)[0] || response.headers.get('set-cookie') || '';
  return setCookie.split(';')[0];
}

async function signIn() {
  const result = await request('/api/auth/login', { method: 'POST', body: { password: OWNER_PASSWORD } });
  return sessionCookie(result.response);
}

describe('youtube channel link', () => {
  it('is owner-only', async () => {
    const status = await request('/api/youtube');
    const videos = await request('/api/youtube/videos');
    const post = await request('/api/youtube/broadcasts', { method: 'POST', body: { videoId: 'dQw4w9WgXcQ' } });
    const unlink = await request('/api/youtube', { method: 'DELETE' });
    const start = await request('/api/auth/google');

    for (const result of [status, videos, post, unlink, start]) {
      assert.equal(result.status, 401);
    }
  });

  it('reports an unconfigured journal instead of failing', async () => {
    const cookie = await signIn();
    const res = await request('/api/youtube', { cookie });

    assert.equal(res.status, 200);
    assert.equal(res.data.configured, false);
    assert.equal(res.data.connected, false);
    assert.equal(res.data.channel, null);
  });

  it('refuses to start the flow without Google credentials', async () => {
    const cookie = await signIn();
    const res = await request('/api/auth/google', { cookie });

    assert.equal(res.status, 503);
  });

  it('sends the owner to Google with a signed state cookie', async () => {
    process.env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
    process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret';

    const cookie = await signIn();
    const res = await request('/api/auth/google', { cookie });

    assert.equal(res.status, 302);
    const location = new URL(res.response.headers.get('location'));
    assert.equal(location.origin + location.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
    assert.equal(location.searchParams.get('client_id'), process.env.GOOGLE_CLIENT_ID);
    assert.equal(location.searchParams.get('access_type'), 'offline');
    assert.equal(location.searchParams.get('redirect_uri'), `${base}/api/auth/google/callback`);
    assert.equal(location.searchParams.get('scope'), 'https://www.googleapis.com/auth/youtube.readonly');

    const state = location.searchParams.get('state');
    assert.match(state, /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);

    const stateCookie = setCookies(res.response).find((value) => value.startsWith('trail_oauth_state='));
    assert.ok(stateCookie, 'a state cookie is set');
    assert.equal(decodeURIComponent(stateCookie.split(';')[0].split('=')[1]), state);
    assert.match(stateCookie, /HttpOnly/);

    const status = await request('/api/youtube', { cookie });
    assert.equal(status.data.configured, true);
  });

  it('derives the public preview origin in the Base44 sandbox', async () => {
    process.env.BASE44_PREVIEW_MODE = '1';
    process.env.BASE44_PUBLIC_HOST_SUFFIX = 'sandbox-1.preview.test';

    const cookie = await signIn();
    const res = await request('/api/auth/google', { cookie });
    const location = new URL(res.response.headers.get('location'));

    assert.equal(
      location.searchParams.get('redirect_uri'),
      'https://3000-sandbox-1.preview.test/api/auth/google/callback',
    );

    delete process.env.BASE44_PREVIEW_MODE;
    delete process.env.BASE44_PUBLIC_HOST_SUFFIX;
  });

  it('rejects a callback whose state does not match', async () => {
    const cookie = await signIn();
    const res = await request('/api/auth/google/callback?code=abc&state=forged.state', { cookie });

    assert.equal(res.status, 302);
    assert.equal(res.response.headers.get('location'), '/broadcasts?youtube=error');
  });

  it('rejects a callback with no state cookie at all', async () => {
    const cookie = await signIn();
    const res = await request('/api/auth/google/callback?code=abc&state=whatever', { cookie });

    assert.equal(res.response.headers.get('location'), '/broadcasts?youtube=error');
  });

  it('reports that a channel must be linked before listing videos or posting', async () => {
    const cookie = await signIn();

    const videos = await request('/api/youtube/videos', { cookie });
    assert.equal(videos.status, 409);

    const post = await request('/api/youtube/broadcasts', {
      method: 'POST',
      cookie,
      body: { videoId: 'dQw4w9WgXcQ' },
    });
    assert.equal(post.status, 409);
  });

  it('validates the video id and note before calling YouTube', async () => {
    const cookie = await signIn();

    const badId = await request('/api/youtube/broadcasts', {
      method: 'POST',
      cookie,
      body: { videoId: 'nope' },
    });
    assert.equal(badId.status, 400);

    const longNote = await request('/api/youtube/broadcasts', {
      method: 'POST',
      cookie,
      body: { videoId: 'dQw4w9WgXcQ', note: 'x'.repeat(601) },
    });
    assert.equal(longNote.status, 400);
  });

  it('unlinks the channel', async () => {
    const cookie = await signIn();
    const res = await request('/api/youtube', { method: 'DELETE', cookie });

    assert.equal(res.status, 200);
    assert.deepEqual(res.data, { ok: true });

    const status = await request('/api/youtube', { cookie });
    assert.equal(status.data.connected, false);
  });
});
