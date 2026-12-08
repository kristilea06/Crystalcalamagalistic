import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';

// Configure the app before importing it: store.js reads DATA_DIR at module load.
const OWNER_PASSWORD = 'integration-owner-pass';
process.env.SESSION_SECRET = 'integration-session-secret';
process.env.OWNER_PASSWORD = OWNER_PASSWORD;
process.env.DATA_DIR = await mkdtemp(path.join(tmpdir(), 'trail-plan-test-'));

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

async function signIn() {
  const result = await request('/api/auth/login', { method: 'POST', body: { password: OWNER_PASSWORD } });
  return sessionCookie(result.response);
}

describe('trip plan', () => {
  it('seeds the Lake Houston field book for anyone to read', async () => {
    const res = await request('/api/plan');

    assert.equal(res.status, 200);
    assert.equal(res.data.plan.title, 'Lake Houston');
    assert.equal(res.data.plan.itinerary.days.length, 3);
    assert.equal(res.data.plan.gear.items.length, 18);
    assert.deepEqual(res.data.notes, []);
  });

  it('refuses plan edits from visitors', async () => {
    const current = (await request('/api/plan')).data.plan;
    const res = await request('/api/plan', {
      method: 'PUT',
      body: { ...current, title: 'Hijacked' },
    });

    assert.equal(res.status, 401);
    assert.equal((await request('/api/plan')).data.plan.title, 'Lake Houston');
  });

  it('lets the owner rewrite the plan and keeps the shipped photos', async () => {
    const cookie = await signIn();
    const current = (await request('/api/plan')).data.plan;

    const res = await request('/api/plan', {
      method: 'PUT',
      cookie,
      body: {
        ...current,
        title: 'Lake Houston Solo',
        heroImage: 'https://example.com/evil.jpg',
        why: { ...current.why, paragraphs: ['A shorter reason.'] },
        gear: { ...current.gear, items: [{ name: 'Hammock', value: '1.50 lbs' }] },
      },
    });

    assert.equal(res.status, 200);
    assert.equal(res.data.plan.title, 'Lake Houston Solo');
    assert.equal(res.data.plan.heroImage, '/plan/boardwalk.webp');
    assert.deepEqual(res.data.plan.why.paragraphs, ['A shorter reason.']);
    assert.equal(res.data.plan.gear.items.length, 1);

    const stored = (await request('/api/plan')).data.plan;
    assert.equal(stored.title, 'Lake Houston Solo');

    // Put the seeded copy back for the rest of the suite.
    await request('/api/plan', { method: 'PUT', cookie, body: current });
  });

  it('rejects a plan without a title or any days', async () => {
    const cookie = await signIn();
    const current = (await request('/api/plan')).data.plan;

    const noTitle = await request('/api/plan', { method: 'PUT', cookie, body: { ...current, title: '' } });
    assert.equal(noTitle.status, 400);
    assert.match(noTitle.data.fields.title, /title/i);

    const noDays = await request('/api/plan', {
      method: 'PUT',
      cookie,
      body: { ...current, itinerary: { ...current.itinerary, days: [] } },
    });
    assert.equal(noDays.status, 400);
  });
});

describe('field notes', () => {
  it('lets anyone leave a note', async () => {
    const created = await request('/api/plan/notes', {
      method: 'POST',
      body: { name: '  Dana  ', body: '  The overlook is worth the extra mile.  ' },
    });

    assert.equal(created.status, 201);
    assert.equal(created.data.note.name, 'Dana');
    assert.equal(created.data.note.body, 'The overlook is worth the extra mile.');
    assert.match(created.data.note.id, /^n_/);

    const listed = await request('/api/plan');
    assert.equal(listed.data.notes.length, 1);
    assert.equal(listed.data.notes[0].id, created.data.note.id);
  });

  it('falls back to a visitor name and rejects empty notes', async () => {
    const anonymous = await request('/api/plan/notes', {
      method: 'POST',
      body: { body: 'No name given.' },
    });
    assert.equal(anonymous.status, 201);
    assert.equal(anonymous.data.note.name, 'A visitor');

    const empty = await request('/api/plan/notes', { method: 'POST', body: { body: '   ' } });
    assert.equal(empty.status, 400);

    const tooLong = await request('/api/plan/notes', {
      method: 'POST',
      body: { body: 'x'.repeat(501) },
    });
    assert.equal(tooLong.status, 400);
  });

  it('only lets the owner delete a note', async () => {
    const notes = (await request('/api/plan')).data.notes;
    const target = notes[0];

    const visitor = await request(`/api/plan/notes/${target.id}`, { method: 'DELETE' });
    assert.equal(visitor.status, 401);

    const cookie = await signIn();
    const owner = await request(`/api/plan/notes/${target.id}`, { method: 'DELETE', cookie });
    assert.equal(owner.status, 200);

    const remaining = (await request('/api/plan')).data.notes;
    assert.equal(remaining.some((note) => note.id === target.id), false);
  });
});
