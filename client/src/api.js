const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export async function api(path, body) {
  const res = await fetch(BASE + '/api/secrets' + path, body && {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => { throw new Error('Cannot reach the server. Check your connection and retry.'); });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Request failed.'), { status: res.status });
  return data;
}
