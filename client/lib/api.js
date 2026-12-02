const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Address of the API server without the /api part. Uploaded photos are served from here.
export const API_ORIGIN = (API_URL || '').replace(/\/api\/?$/, '');

// One function for every API call: adds the token, sends JSON (or a file form), throws a clear error
export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');
  const isForm = body instanceof FormData;

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      // For a file form the browser sets the Content-Type itself (it must include the form boundary)
      ...(!isForm && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}
