export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields || null;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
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
};
