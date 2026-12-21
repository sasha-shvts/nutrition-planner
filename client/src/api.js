let onUnauthorized = () => {};

// AuthProvider передає сюди функцію виходу
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body && JSON.stringify(body) });
  } catch {
    throw new Error('Немає зв’язку з сервером');
  }
  if (res.status === 204) return null;

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // Термін дії токена минув
    if (res.status === 401 && token) onUnauthorized();
    const error = new Error(data?.error ?? 'Помилка на сервері');
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}
