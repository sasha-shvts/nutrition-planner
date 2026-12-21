import { PGlite } from '@electric-sql/pglite';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { applySchema, seedDatabase } from '../db/seed.js';
import { createApp } from '../src/app.js';

let app;
beforeAll(async () => {
  const db = new PGlite();
  await applySchema(db);
  await seedDatabase(db);
  app = createApp({ db, jwtSecret: 'test-secret' });
}, 30000);

let counter = 0;
async function newUser() {
  counter += 1;
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email: `user${counter}@example.com`, password: 'testpass123' });
  const auth = { Authorization: `Bearer ${res.body.token}` };
  return {
    status: res.status,
    get: (url) => request(app).get(url).set(auth),
    post: (url, body) => request(app).post(url).set(auth).send(body),
    put: (url, body) => request(app).put(url).set(auth).send(body),
    del: (url) => request(app).delete(url).set(auth),
  };
}

const profile = {
  allergens: ['nuts', 'lactose'], dailyKcal: 1800, dailyCarbLimit: 200,
  mealsPerDay: 4, weeklyBudget: 2500,
};

describe('вхід і реєстрація', () => {
  it('реєструє користувача і впускає з тим самим паролем', async () => {
    const data = { email: 'Sasha@Example.com', password: 'testpass123' };
    expect((await request(app).post('/api/auth/register').send(data)).status).toBe(201);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ ...data, email: 'sasha@example.com' });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });

  it('не реєструє ту саму пошту двічі', async () => {
    const data = { email: 'twice@example.com', password: 'testpass123' };
    await request(app).post('/api/auth/register').send(data);

    expect((await request(app).post('/api/auth/register').send(data)).status).toBe(409);
  });

  it.each([
    { email: 'не пошта', password: 'testpass123' },
    { email: 'a@example.com', password: 'short' },
    {},
  ])('відхиляє некоректні дані %o', async (data) => {
    expect((await request(app).post('/api/auth/register').send(data)).status).toBe(400);
  });

  it('не впускає з чужим паролем', async () => {
    await newUser();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user1@example.com', password: 'wrongpass123' });

    expect(res.status).toBe(401);
  });

  it.each(['/api/profile', '/api/pantry', '/api/ingredients'])('%s без токена дає 401', async (url) => {
    expect((await request(app).get(url)).status).toBe(401);
  });
});

describe('профіль', () => {
  it('має значення за замовчуванням і зберігає зміни', async () => {
    const user = await newUser();
    expect((await user.get('/api/profile')).body).toEqual({
      allergens: [], dailyKcal: 2000, dailyCarbLimit: null, mealsPerDay: 3, weeklyBudget: 2000,
      excludedIngredients: [], diabetes: false,
    });

    expect((await user.put('/api/profile', profile)).status).toBe(200);
    expect((await user.get('/api/profile')).body).toEqual({ ...profile, excludedIngredients: [], diabetes: false });
  });

  it.each([
    { allergens: ['dust'] }, { mealsPerDay: 6 }, { dailyKcal: -1 },
    { weeklyBudget: 0 }, { dailyCarbLimit: 'багато' },
  ])('відхиляє %o', async (change) => {
    const user = await newUser();

    expect((await user.put('/api/profile', { ...profile, ...change })).status).toBe(400);
  });
});

describe('комора', () => {
  it('додає, змінює, показує й видаляє продукт', async () => {
    const user = await newUser();
    const [ingredient] = (await user.get('/api/ingredients')).body;

    const added = await user.post('/api/pantry', {
      ingredientId: ingredient.id, grams: 300, expiresAt: '2026-12-31',
    });
    expect(added.status).toBe(201);

    await user.put(`/api/pantry/${added.body.id}`, { grams: 150, expiresAt: null });
    expect((await user.get('/api/pantry')).body).toEqual([
      { id: added.body.id, ingredientId: ingredient.id, name: ingredient.name, grams: 150, expiresAt: null },
    ]);

    expect((await user.del(`/api/pantry/${added.body.id}`)).status).toBe(204);
    expect((await user.get('/api/pantry')).body).toEqual([]);
  });

  it.each([
    { grams: 0 }, { grams: -5 }, { grams: 1.5 }, { expiresAt: '2026-02-30' },
    { ingredientId: 999999 },
  ])('відхиляє %o', async (change) => {
    const user = await newUser();

    const res = await user.post('/api/pantry', { ingredientId: 1, grams: 100, ...change });

    expect(res.status).toBe(400);
  });

  it('не дає чіпати чужі продукти', async () => {
    const owner = await newUser();
    const stranger = await newUser();
    const [ingredient] = (await owner.get('/api/ingredients')).body;
    const { body } = await owner.post('/api/pantry', { ingredientId: ingredient.id, grams: 100 });

    expect((await stranger.put(`/api/pantry/${body.id}`, { grams: 1 })).status).toBe(404);
    expect((await stranger.del(`/api/pantry/${body.id}`)).status).toBe(404);
    expect((await stranger.get('/api/pantry')).body).toEqual([]);
    expect((await owner.get('/api/pantry')).body).toHaveLength(1);
  });
});

describe('куплене в комору', () => {
  it('додає всі продукти одним запитом', async () => {
    const user = await newUser();
    const res = await user.post('/api/pantry/bulk', {
      items: [{ ingredientId: 1, grams: 800 }, { ingredientId: 2, grams: 500 }],
    });

    expect(res.status).toBe(201);
    const pantry = (await user.get('/api/pantry')).body;
    expect(pantry.map((i) => [i.ingredientId, i.grams]).sort()).toEqual([[1, 800], [2, 500]]);
  });

  it('не додає нічого, якщо хоч один рядок хибний', async () => {
    const user = await newUser();
    for (const items of [
      [], 'x', [{ ingredientId: 1, grams: 800 }, { ingredientId: 99999, grams: 1 }],
      [{ ingredientId: 1, grams: 0 }], [null],
    ]) {
      expect((await user.post('/api/pantry/bulk', { items })).status).toBe(400);
    }
    expect((await user.get('/api/pantry')).body).toEqual([]);
  });
});
