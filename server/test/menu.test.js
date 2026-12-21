import { dishes } from '../db/data.js';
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

const base = {
  allergens: [], dailyKcal: 2000, dailyCarbLimit: null, mealsPerDay: 3, weeklyBudget: 10000,
};
let counter = 0;
async function newUser(profile = {}) {
  counter += 1;
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email: `menu${counter}@example.com`, password: 'testpass123' });
  const auth = { Authorization: `Bearer ${res.body.token}` };
  const user = {
    get: (url) => request(app).get(url).set(auth),
    post: (url, body) => request(app).post(url).set(auth).send(body),
    put: (url, body) => request(app).put(url).set(auth).send(body),
  };
  await user.put('/api/profile', { ...base, ...profile });
  return user;
}

describe('GET /api/dishes', () => {
  it('позначає небезпечні страви й пояснює причину', async () => {
    const user = await newUser({ allergens: ['nuts'] });
    const { body } = await user.get('/api/dishes');

    const pesto = body.find((d) => d.name === 'Паста з песто та куркою');
    expect(body).toHaveLength(dishes.length);
    expect(pesto.safe).toBe(false);
    expect(pesto.reasons[0].path).toEqual(['Соус песто', 'Кедрові горіхи']);
    expect(pesto.nutrition.kcal).toBeGreaterThan(0);
  });
});

describe('меню', () => {
  it('спочатку порожнє', async () => {
    const user = await newUser();

    expect((await user.get('/api/menu')).body).toEqual({ menu: null });
    expect((await user.get('/api/shopping-list')).body).toEqual({ items: [], total: 0, skipped: 0 });
  });

  it('генерується, зберігається й дає список покупок', async () => {
    const user = await newUser();

    const created = await user.post('/api/menu/generate');
    expect(created.status).toBe(201);
    expect(created.body.menu.entries).toHaveLength(21);

    const { menu } = (await user.get('/api/menu')).body;
    expect(menu).toEqual(created.body.menu);
    const list = (await user.get('/api/shopping-list')).body;
    expect(list.total).toBe(menu.totalCost);
    expect(menu.entries.every((e) => e.dish.portion >= 0.75 && e.dish.portion <= 2)).toBe(true);
    expect(list.items[0]).toEqual(expect.objectContaining({ name: expect.any(String), packs: expect.any(Number) }));
  });

  it('пояснює, чому меню скласти неможливо', async () => {
    const user = await newUser({ weeklyBudget: 1 });

    const res = await user.post('/api/menu/generate');

    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({ reason: 'budget', error: expect.stringContaining('грн') });
  });

  it('пропонує лише дозволені заміни й виконує заміну', async () => {
    const user = await newUser({ allergens: ['nuts'] });
    const { menu } = (await user.post('/api/menu/generate')).body;
    const entry = menu.entries[1];

    const options = (await user.get(`/api/menu/entries/${entry.id}/alternatives`)).body;
    expect(options.length).toBeGreaterThan(0);
    expect(options.every((d) => d.safe && d.mealTypes.includes(entry.slot))).toBe(true);

    const res = await user.put(`/api/menu/entries/${entry.id}`, { dishId: options[0].id });
    expect(res.status).toBe(200);
    expect(res.body.menu.entries[1].dish.id).toBe(options[0].id);
  });

  it('не дає поставити небезпечну страву', async () => {
    const user = await newUser({ allergens: ['nuts'] });
    const { menu } = (await user.post('/api/menu/generate')).body;
    const dishes = (await user.get('/api/dishes')).body;
    const pesto = dishes.find((d) => d.name === 'Паста з песто та куркою');
    const lunch = menu.entries.find((e) => e.slot === 'lunch');

    const res = await user.put(`/api/menu/entries/${lunch.id}`, { dishId: pesto.id });

    expect(res.status).toBe(422);
    expect(res.body.reason).toBe('unsafe');
  });

  it('позначає страви, що стали небезпечними після зміни профілю, і не купує для них', async () => {
    const user = await newUser();
    await user.post('/api/menu/generate');

    await user.put('/api/profile', { ...base, allergens: ['gluten', 'lactose', 'eggs'] });
    const { menu } = (await user.get('/api/menu')).body;
    const unsafe = menu.entries.filter((e) => !e.dish.safe);
    const list = (await user.get('/api/shopping-list')).body;

    expect(unsafe.length).toBeGreaterThan(0);
    expect(list.skipped).toBe(unsafe.length);
  });

  it('не дає змінювати чуже меню', async () => {
    const owner = await newUser();
    const stranger = await newUser();
    const { menu } = (await owner.post('/api/menu/generate')).body;
    const url = `/api/menu/entries/${menu.entries[0].id}`;

    expect((await stranger.get(`${url}/alternatives`)).status).toBe(404);
    expect((await stranger.put(url, { dishId: 1 })).status).toBe(404);
  });
});
