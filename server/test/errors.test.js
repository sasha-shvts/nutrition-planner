import { PGlite } from '@electric-sql/pglite';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { applySchema } from '../db/seed.js';
import { createApp } from '../src/app.js';

let app;
beforeAll(async () => {
  const db = new PGlite();
  await applySchema(db);
  app = createApp({ db, jwtSecret: 'test-secret' });
}, 30000);

const register = (password) =>
  request(app).post('/api/auth/register').send({ email: 'e@example.com', password });

describe('повідомлення про помилки', () => {
  it('пояснює українською, що запит зіпсований', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Неправильний формат запиту');
  });

  it('короткий і задовгий пароль мають різні пояснення', async () => {
    expect((await register('a'.repeat(7))).body.error).toBe('Пароль має містити щонайменше 8 символів');
    expect((await register('я'.repeat(37))).body.error)
      .toBe('Пароль задовгий: не більше 72 латинських або 36 українських літер');
  });
});
