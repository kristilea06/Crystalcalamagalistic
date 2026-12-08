import { createHmac, timingSafeEqual } from 'node:crypto';

export const COOKIE_NAME = 'trail_owner';
export const SESSION_MAX_AGE_S = 60 * 60 * 24 * 30;

function sessionSecret() {
  return process.env.SESSION_SECRET || 'dev-only-session-secret';
}

/**
 * Session signatures are keyed by SESSION_SECRET *and* OWNER_PASSWORD, so a valid
 * owner cookie can only exist for the current owner password: rotating
 * OWNER_PASSWORD immediately invalidates every session already handed out.
 */
function signingKey() {
  return createHmac('sha256', sessionSecret())
    .update(`owner-session:${process.env.OWNER_PASSWORD || ''}`)
    .digest();
}

function sign(payload) {
  return createHmac('sha256', signingKey()).update(payload).digest('base64url');
}

export function ownerPasswordConfigured() {
  return Boolean(process.env.OWNER_PASSWORD);
}

export function createSessionToken() {
  const expiresAt = String(Date.now() + SESSION_MAX_AGE_S * 1000);
  return `${expiresAt}.${sign(expiresAt)}`;
}

export function readCookie(header, name) {
  if (!header) return null;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

export function isOwnerRequest(req) {
  const token = readCookie(req.headers.cookie, COOKIE_NAME);
  if (!token) return false;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return false;
  const expected = Buffer.from(sign(payload));
  const provided = Buffer.from(signature);
  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) return false;
  const expiresAt = Number(payload);
  return Number.isFinite(expiresAt) && expiresAt > Date.now();
}

export function ownerPasswordMatches(candidate) {
  const expected = process.env.OWNER_PASSWORD || '';
  if (!expected) return false;
  // Compare fixed-length digests in constant time, so the response time never
  // reveals the password's length or its prefix.
  const digest = (value) => createHmac('sha256', sessionSecret()).update(String(value)).digest();
  return timingSafeEqual(digest(candidate ?? ''), digest(expected));
}

export function ownerCookie(req, value, maxAgeSeconds) {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (req.secure) parts.push('Secure');
  return parts.join('; ');
}
