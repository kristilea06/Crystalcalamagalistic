// Google sign-in for the owner, so the broadcasts page can list the videos on their
// own YouTube channel instead of pasting links one at a time. Everything here runs
// server-side: the browser never sees the client secret or the refresh token.

const AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const API_ENDPOINT = 'https://www.googleapis.com/youtube/v3';

// Read-only is enough to list the channel and its uploads; nothing here posts video.
const SCOPE = 'https://www.googleapis.com/auth/youtube.readonly';

export function googleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

// Google matches redirect URIs byte for byte, so every host the journal is reached on
// has to be registered in the Cloud console. GOOGLE_REDIRECT_URI pins it explicitly;
// otherwise it is derived from the request the owner made.
export function redirectUriFor(req) {
  const configured = String(process.env.GOOGLE_REDIRECT_URI || '').trim();
  if (configured) return configured;

  // In the Base44 preview the request arrives on the sandbox's internal host, which
  // Google cannot send the browser back to. The public preview origin is the address
  // the owner actually reached the journal on, so that is the URI to register.
  const previewSuffix = String(process.env.BASE44_PUBLIC_HOST_SUFFIX || '').trim();
  if (process.env.BASE44_PREVIEW_MODE === '1' && previewSuffix) {
    return `https://3000-${previewSuffix}/api/auth/google/callback`;
  }

  return `${req.protocol}://${req.get('host')}/api/auth/google/callback`;
}

export function buildAuthUrl({ redirectUri, state }) {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || '',
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: SCOPE,
    // offline + consent is what makes Google hand back a refresh token.
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
  });
  return `${AUTH_ENDPOINT}?${params}`;
}

async function tokenRequest(params) {
  const response = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID || '',
      client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
      ...params,
    }),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.access_token) {
    throw new Error(data?.error_description || data?.error || 'Google refused the token request.');
  }
  return data;
}

function expiryFrom(data) {
  return new Date(Date.now() + (Number(data.expires_in) || 3600) * 1000).toISOString();
}

export async function exchangeCode({ code, redirectUri }) {
  const data = await tokenRequest({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
  });
  return {
    refreshToken: data.refresh_token || null,
    accessToken: data.access_token,
    expiresAt: expiryFrom(data),
  };
}

export async function refreshAccess(refreshToken) {
  const data = await tokenRequest({ grant_type: 'refresh_token', refresh_token: refreshToken });
  return { accessToken: data.access_token, expiresAt: expiryFrom(data) };
}

async function youtubeGet(pathname, params, accessToken) {
  const url = new URL(`${API_ENDPOINT}/${pathname}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);

  const response = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error?.message || 'The YouTube API refused the request.');
  }
  return data;
}

export async function fetchChannel(accessToken) {
  const data = await youtubeGet('channels', { part: 'snippet,contentDetails', mine: 'true' }, accessToken);
  const item = data?.items?.[0];
  if (!item) return null;
  return {
    id: item.id,
    title: item.snippet?.title || 'YouTube channel',
    uploads: item.contentDetails?.relatedPlaylists?.uploads || null,
  };
}

// Only the fields the page shows, so nothing client-supplied reaches the archive.
export async function fetchUploads(accessToken, playlistId) {
  const data = await youtubeGet(
    'playlistItems',
    { part: 'snippet,contentDetails', playlistId, maxResults: '12' },
    accessToken,
  );
  return (data?.items || [])
    .map((item) => ({
      id: item.contentDetails?.videoId,
      title: item.snippet?.title || 'Untitled video',
      publishedAt: item.contentDetails?.videoPublishedAt || item.snippet?.publishedAt || null,
    }))
    .filter((video) => video.id);
}

export async function fetchVideo(accessToken, videoId) {
  const data = await youtubeGet('videos', { part: 'snippet', id: videoId }, accessToken);
  const item = data?.items?.[0];
  if (!item) return null;
  return {
    id: item.id,
    title: item.snippet?.title || 'Untitled video',
    publishedAt: item.snippet?.publishedAt || null,
    channelId: item.snippet?.channelId || null,
  };
}
