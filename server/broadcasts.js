// Broadcasts are short audio recordings the owner posts; anyone with the link can
// listen. The browser sends the file as the raw request body (no multipart parser),
// with the title, date and note in the query string.

const TYPE_EXTENSIONS = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/aac': 'aac',
};

const EXTENSION_TYPES = {
  webm: 'audio/webm',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  wav: 'audio/wav',
  aac: 'audio/aac',
};

export const MAX_AUDIO_BYTES = 50 * 1024 * 1024;

// Some browsers report an empty or generic type for a picked file, so fall back to
// the extension in the filename the client sent. Only whitelisted values survive.
export function resolveAudioType(mime, filename) {
  const declared = String(mime || '').split(';')[0].trim().toLowerCase();
  if (TYPE_EXTENSIONS[declared]) return { mime: declared, ext: TYPE_EXTENSIONS[declared] };

  const ext = String(filename || '').split('.').pop().toLowerCase();
  if (EXTENSION_TYPES[ext]) return { mime: EXTENSION_TYPES[ext], ext };

  return null;
}

const LOOM_HOSTS = new Set(['loom.com', 'www.loom.com']);
const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']);
const YOUTUBE_ID = /^[A-Za-z0-9_-]{6,20}$/;

// A broadcast can also be a Loom or YouTube link instead of an uploaded file. Only the
// video id survives, so the page always embeds the provider rather than a stored URL.
export function parseVideoLink(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;

  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

  const host = url.hostname.toLowerCase();

  if (LOOM_HOSTS.has(host)) {
    const match = url.pathname.match(/^\/(?:share|embed|v)\/([A-Za-z0-9]{16,64})\/?$/);
    if (!match) return null;
    return { source: 'loom', id: match[1], url: `https://www.loom.com/share/${match[1]}` };
  }

  if (YOUTUBE_HOSTS.has(host)) {
    const match =
      url.pathname.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{6,20})\/?$/) ||
      (host === 'youtu.be' ? url.pathname.match(/^\/([A-Za-z0-9_-]{6,20})\/?$/) : null);
    const id = url.searchParams.get('v') || match?.[1];
    if (!id || !YOUTUBE_ID.test(id)) return null;
    return { source: 'youtube', id, url: `https://www.youtube.com/watch?v=${id}` };
  }

  return null;
}

export function parseBroadcast(body) {
  const errors = {};

  const title = String(body?.title ?? '').trim();
  if (!title) errors.title = 'Give the broadcast a name.';
  else if (title.length > 120) errors.title = 'Keep the name under 120 characters.';

  const date = String(body?.date ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
    errors.date = 'Pick the date you recorded it.';
  }

  const note = String(body?.note ?? '').trim();
  if (note.length > 600) errors.note = 'Keep the note under 600 characters.';

  if (Object.keys(errors).length > 0) return { errors };

  return { value: { title, date, note } };
}
