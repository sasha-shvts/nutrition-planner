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
});

const post = (url, email, password) => request(app).post(url).send({ email, password });

describe('обмеження спроб входу', () => {
  it('після 10 невдалих спроб відмовляє навіть із правильним паролем', async () => {
    await post('/api/auth/register', 'a@example.com', 'testpass123');
    for (let i = 0; i < 10; i += 1) {
      expect((await post('/api/auth/login', 'a@example.com', 'wrongpass1')).status).toBe(401);
    }

    const res = await post('/api/auth/login', 'A@example.com', 'testpass123');

    expect(res.status).toBe(429);
    expect(res.body.error).toMatch('Забагато спроб');
  });
});
