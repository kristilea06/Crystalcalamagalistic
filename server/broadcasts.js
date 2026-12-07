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
