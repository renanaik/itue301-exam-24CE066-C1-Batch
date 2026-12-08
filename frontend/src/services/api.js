const env = import.meta.env

async function request(path, { method = 'GET', token, body, signal } = {}) {
  const baseUrl = env.VITE_API_URL || 'http://localhost:5001/api/v1'
  const response = await fetch(`${baseUrl.replace(/\/$/, '')}${path}`, {
    method,
    signal,
    headers: {
      Accept: 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: body && JSON.stringify(body),
  })
  const data = response.headers.get('content-type')?.includes('application/json')
    ? await response.json()
    : null

  if (!response.ok || data?.success === false) {
    throw Object.assign(new Error(data?.message || `Request failed (${response.status}).`), {
      status: response.status,
    })
  }
  if (data === null && response.status !== 204) {
    throw new Error('The API did not return a JSON response.')
  }
  return data
}

export const api = {
  register: (body) => request('/auth/register', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  listParcels: (token, signal) => request('/parcels', { token, signal }),
  listHubs: (signal) => request('/hubs', { signal }),
  bookParcel: (token, body) => request('/parcels', { method: 'POST', token, body }),
  cancelParcel: (token, trackingId) =>
    request(`/parcels/${encodeURIComponent(trackingId)}/cancel`, { method: 'PATCH', token }),
  updateStatus: (token, id, status) =>
    request(`/parcels/${encodeURIComponent(id)}/status`, { method: 'PATCH', token, body: { status } }),
  toggleHub: (token, id) => request(`/hubs/${encodeURIComponent(id)}`, { method: 'PATCH', token }),
}
