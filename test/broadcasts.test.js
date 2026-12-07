import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';

// Configure the app before importing it: store.js reads DATA_DIR at module load.
const OWNER_PASSWORD = 'integration-owner-pass';
process.env.SESSION_SECRET = 'integration-session-secret';
process.env.OWNER_PASSWORD = OWNER_PASSWORD;
process.env.DATA_DIR = await mkdtemp(path.join(tmpdir(), 'trail-broadcast-test-'));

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

async function uploadAudio(query, bytes, { cookie, contentType = 'audio/webm' } = {}) {
  const headers = { 'Content-Type': contentType };
  if (cookie) headers.Cookie = cookie;

  const response = await fetch(`${base}/api/broadcasts?${new URLSearchParams(query)}`, {
    method: 'POST',
    headers,
    body: bytes,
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

const CLIP = Buffer.from('fake-webm-audio-bytes');

describe('broadcasts', () => {
  it('starts empty and is readable by anyone', async () => {
    const res = await request('/api/broadcasts');

    assert.equal(res.status, 200);
    assert.deepEqual(res.data.broadcasts, []);
  });

  it('refuses an anonymous post', async () => {
    const res = await uploadAudio({ title: 'Sneaky', date: '2026-12-06' }, CLIP);

    assert.equal(res.status, 401);
  });

  it('lets the owner post a recording, then serves it back', async () => {
    const cookie = await signIn();
    const created = await uploadAudio(
      { title: 'Night one, Peach Creek', date: '2026-12-12', note: 'Recorded at the trailhead.' },
      CLIP,
      { cookie },
    );

    assert.equal(created.status, 201);
    assert.equal(created.data.broadcast.title, 'Night one, Peach Creek');
    assert.equal(created.data.broadcast.audio.mime, 'audio/webm');
    assert.equal(created.data.broadcast.audio.bytes, CLIP.length);
    assert.equal(created.data.broadcast.audioUrl, `/api/broadcasts/${created.data.broadcast.id}/audio`);

    const list = await request('/api/broadcasts');
    assert.equal(list.data.broadcasts.length, 1);
    assert.equal(list.data.broadcasts[0].id, created.data.broadcast.id);

    const audio = await fetch(`${base}${created.data.broadcast.audioUrl}`);
    assert.equal(audio.status, 200);
    assert.match(audio.headers.get('content-type') || '', /audio\/webm/);
    assert.deepEqual(Buffer.from(await audio.arrayBuffer()), CLIP);

    const removed = await request(`/api/broadcasts/${created.data.broadcast.id}`, {
      method: 'DELETE',
      cookie,
    });
    assert.equal(removed.status, 200);

    const after = await request('/api/broadcasts');
    assert.deepEqual(after.data.broadcasts, []);

    const goneAudio = await fetch(`${base}${created.data.broadcast.audioUrl}`);
    assert.equal(goneAudio.status, 404);
  });

  it('accepts a generic upload type when the filename says what it is', async () => {
    const cookie = await signIn();
    const created = await uploadAudio(
      { title: 'From a phone', date: '2026-12-13', name: 'voice memo.m4a' },
      CLIP,
      { cookie, contentType: 'application/octet-stream' },
    );

    assert.equal(created.status, 201);
    assert.equal(created.data.broadcast.audio.mime, 'audio/mp4');

    await request(`/api/broadcasts/${created.data.broadcast.id}`, { method: 'DELETE', cookie });
  });

  it('rejects a file that is not audio and a broadcast with no title', async () => {
    const cookie = await signIn();

    const wrongType = await uploadAudio(
      { title: 'A PDF', date: '2026-12-13', name: 'notes.pdf' },
      CLIP,
      { cookie, contentType: 'application/pdf' },
    );
    assert.equal(wrongType.status, 400);

    const noTitle = await uploadAudio({ date: '2026-12-13' }, CLIP, { cookie });
    assert.equal(noTitle.status, 400);
    assert.equal(noTitle.data.fields.title, 'Give the broadcast a name.');
  });

  it('lets the owner post a Loom link instead of a file', async () => {
    const cookie = await signIn();

    const anonymous = await request('/api/broadcasts/link', {
      method: 'POST',
      body: { title: 'Sneaky', date: '2026-12-06', url: 'https://www.loom.com/share/abc123def456abc123def456abc12345' },
    });
    assert.equal(anonymous.status, 401);

    const notLoom = await request('/api/broadcasts/link', {
      method: 'POST',
      body: { title: 'Elsewhere', date: '2026-12-06', url: 'https://example.com/share/abc123def456abc123def456abc12345' },
      cookie,
    });
    assert.equal(notLoom.status, 400);

    const created = await request('/api/broadcasts/link', {
      method: 'POST',
      body: {
        title: 'Packed out, in video',
        date: '2026-12-14',
        note: 'Shot at the campsite.',
        url: 'https://www.loom.com/share/abc123def456abc123def456abc12345?sid=tracking',
      },
      cookie,
    });

    assert.equal(created.status, 201);
    assert.equal(created.data.broadcast.source, 'loom');
    assert.equal(created.data.broadcast.video.id, 'abc123def456abc123def456abc12345');
    assert.equal(created.data.broadcast.audioUrl, undefined);

    const list = await request('/api/broadcasts');
    assert.equal(list.data.broadcasts.length, 1);
    assert.equal(list.data.broadcasts[0].audioUrl, undefined);

    const audio = await fetch(`${base}/api/broadcasts/${created.data.broadcast.id}/audio`);
    assert.equal(audio.status, 404);

    const removed = await request(`/api/broadcasts/${created.data.broadcast.id}`, {
      method: 'DELETE',
      cookie,
    });
    assert.equal(removed.status, 200);

    const after = await request('/api/broadcasts');
    assert.deepEqual(after.data.broadcasts, []);
  });

  it('accepts a YouTube link and keeps only the video id', async () => {
    const cookie = await signIn();

    for (const url of [
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s',
      'https://youtu.be/dQw4w9WgXcQ?si=tracking',
      'https://youtube.com/shorts/dQw4w9WgXcQ',
    ]) {
      const created = await request('/api/broadcasts/link', {
        method: 'POST',
        body: { title: 'On the ridge', date: '2026-12-15', url },
        cookie,
      });

      assert.equal(created.status, 201);
      assert.equal(created.data.broadcast.source, 'youtube');
      assert.equal(created.data.broadcast.video.id, 'dQw4w9WgXcQ');
      assert.equal(created.data.broadcast.video.url, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
      assert.equal(created.data.broadcast.audioUrl, undefined);

      await request(`/api/broadcasts/${created.data.broadcast.id}`, { method: 'DELETE', cookie });
    }

    const notAVideo = await request('/api/broadcasts/link', {
      method: 'POST',
      body: { title: 'Channel page', date: '2026-12-15', url: 'https://www.youtube.com/@trailjournal' },
      cookie,
    });
    assert.equal(notAVideo.status, 400);

    const after = await request('/api/broadcasts');
    assert.deepEqual(after.data.broadcasts, []);
  });
});
