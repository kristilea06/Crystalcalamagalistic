import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';

// Configure the app before importing it: store.js reads DATA_DIR at module load.
const OWNER_PASSWORD = 'integration-owner-pass';
const ROTATED_PASSWORD = 'rotated-owner-pass';
process.env.SESSION_SECRET = 'integration-session-secret';
process.env.OWNER_PASSWORD = OWNER_PASSWORD;
process.env.DATA_DIR = await mkdtemp(path.join(tmpdir(), 'trail-journal-test-'));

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

function sessionCookie(response) {
  const setCookie = response.headers.getSetCookie?.()[0] || response.headers.get('set-cookie') || '';
  return setCookie.split(';')[0];
}

async function signIn(password = OWNER_PASSWORD) {
  const result = await request('/api/auth/login', { method: 'POST', body: { password } });
  return { ...result, cookie: sessionCookie(result.response) };
}

function hikePayload(overrides = {}) {
  return {
    title: 'Integration Ridge',
    date: '2026-10-05',
    location: 'Test Range',
    distanceKm: 12.3,
    elevationGainM: 640,
    durationMin: 240,
    difficulty: 'Moderate',
    notes: 'created by the integration suite',
    ...overrides,
  };
}

async function createAsOwner(overrides) {
  const { cookie } = await signIn();
  const created = await request('/api/hikes', { method: 'POST', body: hikePayload(overrides), cookie });
  assert.equal(created.status, 201, 'authorized create should succeed');
  return { cookie, hike: created.data.hike };
}

async function titles() {
  const { data } = await request('/api/hikes');
  return data.hikes.map((hike) => hike.title);
}

describe('reads stay public', () => {
  it('lists hikes without a session', async () => {
    const { status, data } = await request('/api/hikes');
    assert.equal(status, 200);
    assert.ok(Array.isArray(data.hikes));
    assert.ok(data.hikes.length >= 1);
  });

  it('reports no owner session for anonymous callers', async () => {
    const { status, data } = await request('/api/auth/session');
    assert.equal(status, 200);
    assert.equal(data.owner, false);
  });
});

describe('anonymous sessions cannot mutate hikes', () => {
  it('rejects a create and stores nothing', async () => {
    const created = await request('/api/hikes', {
      method: 'POST',
      body: hikePayload({ title: 'Anonymous intrusion' }),
    });

    assert.equal(created.status, 401);
    assert.match(created.data.error, /owner/i);
    assert.ok(!(await titles()).includes('Anonymous intrusion'));
  });

  it('rejects an update and leaves the hike untouched', async () => {
    const seed = (await request('/api/hikes')).data.hikes[0];

    const updated = await request(`/api/hikes/${seed.id}`, {
      method: 'PUT',
      body: hikePayload({ title: 'Hijacked entry' }),
    });

    assert.equal(updated.status, 401);
    const reread = await request(`/api/hikes/${seed.id}`);
    assert.equal(reread.data.hike.title, seed.title);
    assert.ok(!(await titles()).includes('Hijacked entry'));
  });

  it('rejects a delete and keeps the hike', async () => {
    const seed = (await request('/api/hikes')).data.hikes[0];

    const deleted = await request(`/api/hikes/${seed.id}`, { method: 'DELETE' });

    assert.equal(deleted.status, 401);
    assert.equal((await request(`/api/hikes/${seed.id}`)).status, 200);
  });

  it('checks authorization before payload validation', async () => {
    const res = await request('/api/hikes', { method: 'POST', body: { title: '' } });

    assert.equal(res.status, 401);
    assert.equal(res.data.fields, undefined);
  });
});

describe('forged or tampered session cookies are rejected', () => {
  it('rejects a made-up cookie', async () => {
    const res = await request('/api/hikes', {
      method: 'POST',
      body: hikePayload({ title: 'Forged session' }),
      cookie: 'trail_owner=9999999999999.not-a-real-signature',
    });

    assert.equal(res.status, 401);
    assert.ok(!(await titles()).includes('Forged session'));
  });

  it('rejects a cookie whose signature was altered', async () => {
    const { cookie } = await signIn();
    const altered = cookie.slice(0, -2) + (cookie.endsWith('aa') ? 'bb' : 'aa');
    assert.notEqual(altered, cookie);

    const res = await request('/api/hikes', {
      method: 'POST',
      body: hikePayload({ title: 'Tampered session' }),
      cookie: altered,
    });

    assert.equal(res.status, 401);
    assert.ok(!(await titles()).includes('Tampered session'));
  });

  it('rejects a session cookie under a different name', async () => {
    const { cookie } = await signIn();
    const renamed = cookie.replace('trail_owner=', 'other_session=');

    const res = await request('/api/hikes', {
      method: 'POST',
      body: hikePayload({ title: 'Renamed session' }),
      cookie: renamed,
    });

    assert.equal(res.status, 401);
    assert.ok(!(await titles()).includes('Renamed session'));
  });
});

describe('POST /api/auth/login', () => {
  it('issues no session for a wrong password', async () => {
    const attempt = await signIn('definitely-not-the-password');

    assert.equal(attempt.status, 401);
    assert.equal(attempt.cookie, '');
    assert.equal(attempt.response.headers.get('set-cookie'), null);

    const write = await request('/api/hikes', {
      method: 'POST',
      body: hikePayload({ title: 'After failed login' }),
      cookie: attempt.cookie,
    });
    assert.equal(write.status, 401);
    assert.ok(!(await titles()).includes('After failed login'));
  });

  it('treats a missing password as a failed attempt', async () => {
    const res = await request('/api/auth/login', { method: 'POST', body: {} });
    assert.equal(res.status, 401);
  });
});

describe('an owner session can create, update and delete', () => {
  it('sets an HttpOnly, same-site session cookie', async () => {
    const login = await signIn();
    const setCookie = login.response.headers.getSetCookie?.()[0] || login.response.headers.get('set-cookie') || '';

    assert.equal(login.status, 200);
    assert.equal(login.data.owner, true);
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Lax/);
    assert.match(setCookie, /Path=\//);
    assert.equal((await request('/api/auth/session', { cookie: login.cookie })).data.owner, true);
  });

  it('creates a hike with server-assigned id and timestamps', async () => {
    const { cookie, hike } = await createAsOwner({
      id: 'client-supplied-id',
      createdAt: '2000-01-01T00:00:00.000Z',
      title: 'Owner created ridge',
    });

    try {
      assert.match(hike.id, /^h_[0-9a-f-]{36}$/);
      assert.notEqual(hike.id, 'client-supplied-id');
      assert.notEqual(hike.createdAt, '2000-01-01T00:00:00.000Z');
      assert.equal(hike.title, 'Owner created ridge');
      assert.equal(hike.distanceKm, 12.3);

      assert.ok((await titles()).includes('Owner created ridge'));
      const fetched = await request(`/api/hikes/${hike.id}`);
      assert.equal(fetched.status, 200);
      assert.equal(fetched.data.hike.title, 'Owner created ridge');
    } finally {
      await request(`/api/hikes/${hike.id}`, { method: 'DELETE', cookie });
    }
  });

  it('updates an existing hike and persists the change', async () => {
    const { cookie, hike } = await createAsOwner({ title: 'Before update' });

    try {
      const updated = await request(`/api/hikes/${hike.id}`, {
        method: 'PUT',
        cookie,
        body: hikePayload({ title: 'After update', difficulty: 'Hard', distanceKm: 15.5 }),
      });

      assert.equal(updated.status, 200);
      assert.equal(updated.data.hike.title, 'After update');
      assert.equal(updated.data.hike.difficulty, 'Hard');
      assert.equal(updated.data.hike.createdAt, hike.createdAt, 'createdAt must not change');

      const reread = await request(`/api/hikes/${hike.id}`);
      assert.equal(reread.data.hike.title, 'After update');
      assert.equal(reread.data.hike.distanceKm, 15.5);
      assert.ok(!(await titles()).includes('Before update'));
    } finally {
      await request(`/api/hikes/${hike.id}`, { method: 'DELETE', cookie });
    }
  });

  it('deletes a hike exactly once', async () => {
    const { cookie, hike } = await createAsOwner({ title: 'Temporary entry' });

    const first = await request(`/api/hikes/${hike.id}`, { method: 'DELETE', cookie });
    assert.equal(first.status, 200);
    assert.equal((await request(`/api/hikes/${hike.id}`)).status, 404);
    assert.ok(!(await titles()).includes('Temporary entry'));

    const second = await request(`/api/hikes/${hike.id}`, { method: 'DELETE', cookie });
    assert.equal(second.status, 404);
  });

  it('still validates the payload for the owner', async () => {
    const { cookie } = await signIn();

    const res = await request('/api/hikes', {
      method: 'POST',
      cookie,
      body: { title: '', date: 'not-a-date', distanceKm: -5, elevationGainM: 1, durationMin: 5, difficulty: 'Impossible' },
    });

    assert.equal(res.status, 400);
    assert.ok(res.data.fields.title);
    assert.ok(res.data.fields.date);
    assert.ok(res.data.fields.distanceKm);
    assert.ok(res.data.fields.difficulty);
    assert.equal((await titles()).includes(''), false);
  });

  it('cannot write after logout', async () => {
    const { cookie } = await signIn();
    const logout = await request('/api/auth/logout', { method: 'POST', cookie });
    const cleared = sessionCookie(logout.response);

    assert.equal(logout.status, 200);
    assert.match(logout.response.headers.getSetCookie?.()[0] || '', /Max-Age=0/);

    const res = await request('/api/hikes', {
      method: 'POST',
      cookie: cleared,
      body: hikePayload({ title: 'After logout' }),
    });

    assert.equal(res.status, 401);
    assert.ok(!(await titles()).includes('After logout'));
  });
});

describe('sessions are bound to the current OWNER_PASSWORD', () => {
  it('invalidates existing sessions when the password rotates', async () => {
    const { cookie } = await signIn();
    assert.equal((await request('/api/auth/session', { cookie })).data.owner, true);

    const previous = process.env.OWNER_PASSWORD;
    process.env.OWNER_PASSWORD = ROTATED_PASSWORD;

    try {
      assert.equal((await request('/api/auth/session', { cookie })).data.owner, false);

      const stale = await request('/api/hikes', {
        method: 'POST',
        body: hikePayload({ title: 'Stale session write' }),
        cookie,
      });
      assert.equal(stale.status, 401);

      assert.equal((await signIn(previous)).status, 401);

      const fresh = await signIn(ROTATED_PASSWORD);
      assert.equal(fresh.status, 200);

      const created = await request('/api/hikes', {
        method: 'POST',
        body: hikePayload({ title: 'Rotated session write' }),
        cookie: fresh.cookie,
      });
      assert.equal(created.status, 201);
      await request(`/api/hikes/${created.data.hike.id}`, { method: 'DELETE', cookie: fresh.cookie });
      assert.ok(!(await titles()).includes('Stale session write'));
    } finally {
      process.env.OWNER_PASSWORD = previous;
    }

    assert.equal((await request('/api/auth/session', { cookie })).data.owner, true);
  });
});

describe('without a configured OWNER_PASSWORD', () => {
  it('fails closed', async () => {
    const previous = process.env.OWNER_PASSWORD;
    delete process.env.OWNER_PASSWORD;

    try {
      assert.equal((await signIn('')).status, 503);

      const write = await request('/api/hikes', {
        method: 'POST',
        body: hikePayload({ title: 'Unconfigured password' }),
        cookie: `trail_owner=${Date.now() + 60000}.anything`,
      });
      assert.equal(write.status, 401);
      assert.equal((await request('/api/auth/session')).data.owner, false);
    } finally {
      process.env.OWNER_PASSWORD = previous;
    }
  });
});
