import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, setUnauthorizedHandler } from '../src/api.js';

function fakeBrowser(status, body, token) {
  const store = new Map(token ? [['token', token]] : []);
  vi.stubGlobal('localStorage', {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
  });
  const fetch = vi.fn(async () => new Response(body === null ? null : JSON.stringify(body), { status }));
  vi.stubGlobal('fetch', fetch);
  return { fetch, store };
}

afterEach(() => vi.unstubAllGlobals());

describe('api', () => {
  it('додає токен і надсилає тіло як JSON', async () => {
    const { fetch } = fakeBrowser(200, { ok: true }, 'abc');
    await expect(api('/profile', { method: 'PUT', body: { a: 1 } })).resolves.toEqual({ ok: true });
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe('/api/profile');
    expect(options.headers.Authorization).toBe('Bearer abc');
    expect(options.body).toBe('{"a":1}');
  });

  it('повертає null на 204', async () => {
    fakeBrowser(204, null, 'abc');
    await expect(api('/pantry/1', { method: 'DELETE' })).resolves.toBeNull();
  });

  it('передає текст помилки сервера', async () => {
    fakeBrowser(409, { error: 'Така пошта вже зареєстрована' });
    await expect(api('/auth/register', { method: 'POST', body: {} })).rejects.toMatchObject({
      status: 409,
      message: 'Така пошта вже зареєстрована',
    });
  });

  it('при 401 зі старим токеном виходить з облікового запису', async () => {
    fakeBrowser(401, { error: 'Потрібно увійти' }, 'old');
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    await expect(api('/profile')).rejects.toThrow('Потрібно увійти');
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });
});
