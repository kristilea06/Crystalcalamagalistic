export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields || null;
  }
}

async function request(path, { method = 'GET', body, rawBody, contentType } = {}) {
  const headers = {};
  let payload;
  if (rawBody !== undefined) {
    payload = rawBody;
    if (contentType) headers['Content-Type'] = contentType;
  } else if (body !== undefined) {
    payload = JSON.stringify(body);
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers,
    body: payload,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new ApiError(data?.error || `Request failed (${response.status})`, response.status, data?.fields);
  }

  return data;
}

export const api = {
  session: () => request('/api/auth/session'),
  login: (password) => request('/api/auth/login', { method: 'POST', body: { password } }),
  logout: () => request('/api/auth/logout', { method: 'POST', body: {} }),
  listHikes: () => request('/api/hikes'),
  getHike: (id) => request(`/api/hikes/${encodeURIComponent(id)}`),
  createHike: (hike) => request('/api/hikes', { method: 'POST', body: hike }),
  updateHike: (id, hike) => request(`/api/hikes/${encodeURIComponent(id)}`, { method: 'PUT', body: hike }),
  deleteHike: (id) => request(`/api/hikes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getPlan: () => request('/api/plan'),
  updatePlan: (plan) => request('/api/plan', { method: 'PUT', body: plan }),
  addPlanNote: (note) => request('/api/plan/notes', { method: 'POST', body: note }),
  deletePlanNote: (id) => request(`/api/plan/notes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  listBroadcasts: () => request('/api/broadcasts'),
  createBroadcast: ({ title, date, note, file }) => {
    const query = new URLSearchParams({ title, date, note, name: file.name || '' });
    return request(`/api/broadcasts?${query}`, {
      method: 'POST',
      rawBody: file,
      contentType: file.type || 'application/octet-stream',
    });
  },
  createLinkBroadcast: ({ title, date, note, url }) =>
    request('/api/broadcasts/link', { method: 'POST', body: { title, date, note, url } }),
  deleteBroadcast: (id) => request(`/api/broadcasts/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  youtubeStatus: () => request('/api/youtube'),
  youtubeVideos: () => request('/api/youtube/videos'),
  addYouTubeBroadcast: ({ videoId, note }) =>
    request('/api/youtube/broadcasts', { method: 'POST', body: { videoId, note } }),
  disconnectYouTube: () => request('/api/youtube', { method: 'DELETE' }),
};
