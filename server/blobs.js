// Everything the journal must not lose: the JSON documents, the uploaded recordings and
// the owner's Google tokens. With R2 configured they live in the bucket, so the machine
// running the app can be rebuilt at any time; without it they stay in DATA_DIR, which is
// what the dev stack and the tests use.
//
// R2 speaks the S3 API, so requests are signed with SigV4 by hand instead of pulling in
// an SDK — this app only needs GET, PUT and DELETE over fetch.

import { createHash, createHmac } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';

const DATA_DIR = process.env.DATA_DIR || path.resolve('data');

function setting(name, fallback = '') {
  return String(process.env[name] ?? fallback).trim();
}

function endpoint() {
  const configured = setting('R2_ENDPOINT').replace(/\/+$/, '');
  if (configured) return configured;
  const account = setting('R2_ACCOUNT_ID');
  return account ? `https://${account}.r2.cloudflarestorage.com` : '';
}

// Keys are namespaced, so one bucket can hold more than one journal.
function keyFor(name) {
  const prefix = setting('R2_PREFIX', 'journal').replace(/^\/+|\/+$/g, '');
  return prefix ? `${prefix}/${name}` : name;
}

export function blobsConfigured() {
  return Boolean(
    endpoint() && setting('R2_BUCKET') && setting('R2_ACCESS_KEY_ID') && setting('R2_SECRET_ACCESS_KEY'),
  );
}

export function localPath(name) {
  return path.join(DATA_DIR, name);
}

// R2 expects "auto"; other S3 implementations (MinIO, in the verification run) want a
// real region.
function region() {
  return setting('R2_REGION', 'auto');
}

const hmac = (key, value) => createHmac('sha256', key).update(value).digest();
const sha256 = (value) => createHash('sha256').update(value).digest('hex');

async function request(method, name, { body, headers = {} } = {}) {
  const key = keyFor(name)
    .split('/')
    .map(encodeURIComponent)
    .join('/');
  const url = new URL(`${endpoint()}/${encodeURIComponent(setting('R2_BUCKET'))}/${key}`);

  const payload = body ?? Buffer.alloc(0);
  const payloadHash = sha256(payload);
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const scope = `${dateStamp}/${region()}/s3/aws4_request`;
  const signedHeaders = 'host;x-amz-content-sha256;x-amz-date';
  const canonicalHeaders =
    `host:${url.host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;
  const canonicalRequest = [
    method,
    url.pathname,
    url.search.slice(1),
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256(canonicalRequest)].join('\n');

  const signingKey = hmac(
    hmac(hmac(hmac(`AWS4${setting('R2_SECRET_ACCESS_KEY')}`, dateStamp), region()), 's3'),
    'aws4_request',
  );
  const signature = createHmac('sha256', signingKey).update(stringToSign).digest('hex');

  return fetch(url, {
    method,
    headers: {
      ...headers,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
      authorization:
        `AWS4-HMAC-SHA256 Credential=${setting('R2_ACCESS_KEY_ID')}/${scope}, ` +
        `SignedHeaders=${signedHeaders}, Signature=${signature}`,
    },
    body: body ?? undefined,
  });
}

export async function readBlob(name) {
  if (!blobsConfigured()) {
    try {
      return await fs.readFile(localPath(name));
    } catch (error) {
      if (error.code === 'ENOENT') return null;
      throw error;
    }
  }

  const response = await request('GET', name);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`R2 read of ${name} failed (${response.status}).`);
  return Buffer.from(await response.arrayBuffer());
}

export async function writeBlob(name, buffer, contentType = 'application/json') {
  if (!blobsConfigured()) {
    const file = localPath(name);
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    await fs.writeFile(tmp, buffer);
    await fs.rename(tmp, file);
    return;
  }

  const response = await request('PUT', name, {
    body: buffer,
    headers: { 'content-type': contentType },
  });
  if (!response.ok) throw new Error(`R2 write of ${name} failed (${response.status}).`);
}

export async function deleteBlob(name) {
  if (!blobsConfigured()) {
    try {
      await fs.unlink(localPath(name));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    return;
  }

  const response = await request('DELETE', name);
  if (!response.ok && response.status !== 404) {
    throw new Error(`R2 delete of ${name} failed (${response.status}).`);
  }
}

// Serves a recording, passing Range through so listeners can scrub. The local branch
// keeps sendFile's range handling; the R2 branch forwards the range header and copies
// the headers R2 answers with.
export async function sendStoredAudio(req, res, file, mime) {
  const name = `broadcasts/${path.basename(file)}`;

  if (!blobsConfigured()) {
    res.type(mime);
    await new Promise((resolve) => {
      res.sendFile(localPath(name), (error) => {
        if (error && !res.headersSent) {
          res.status(404).json({ error: 'That recording is missing from the archive.' });
        }
        resolve();
      });
    });
    return;
  }

  const range = req.headers.range;
  const response = await request('GET', name, range ? { headers: { range } } : {});
  if (response.status === 404) {
    res.status(404).json({ error: 'That recording is missing from the archive.' });
    return;
  }
  if (!response.ok && response.status !== 206) {
    throw new Error(`R2 read of ${name} failed (${response.status}).`);
  }

  res.status(response.status);
  res.type(mime);
  for (const header of ['content-length', 'content-range', 'accept-ranges', 'etag', 'last-modified']) {
    const value = response.headers.get(header);
    if (value) res.setHeader(header, value);
  }
  Readable.fromWeb(response.body).pipe(res);
}
