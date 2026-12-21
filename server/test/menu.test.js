import { dishes } from '../db/data.js';
import { PGlite } from '@electric-sql/pglite';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { applySchema, seedDatabase } from '../db/seed.js';
import { createApp } from '../src/app.js';

let app;
let db;
beforeAll(async () => {
  db = new PGlite();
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
    del: (url) => request(app).delete(url).set(auth),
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

describe('2–5 прийомів їжі', () => {
  it.each([
    [2, ['breakfast', 'dinner']],
    [5, ['breakfast', 'snack', 'lunch', 'snack2', 'dinner']],
  ])('складає меню на %i прийоми їжі по порядку дня', async (mealsPerDay, slots) => {
    const user = await newUser({ mealsPerDay });
    const { status, body } = await user.post('/api/menu/generate');

    expect(status).toBe(201);
    expect(body.menu.entries).toHaveLength(7 * mealsPerDay);
    expect(body.menu.entries.slice(0, mealsPerDay).map((e) => e.slot)).toEqual(slots);
  }, 20000);

  it('дозволяє замінити другий перекус іншим перекусом', async () => {
    const user = await newUser({ mealsPerDay: 5 });
    const { body } = await user.post('/api/menu/generate');
    const entry = body.menu.entries.find((e) => e.slot === 'snack2');
    const alternatives = (await user.get(`/api/menu/entries/${entry.id}/alternatives`)).body;

    expect(alternatives.length).toBeGreaterThan(0);
    expect(alternatives.every((d) => d.mealTypes.includes('snack'))).toBe(true);
    const res = await user.put(`/api/menu/entries/${entry.id}`, { dishId: alternatives[0].id });
    expect(res.status).toBe(200);
  }, 20000);
});

describe('свої виключення та діабет', () => {
  const idOf = async (user, name) =>
    (await user.get('/api/ingredients')).body.find((i) => i.name === name).id;

  it('меню обходить виключені продукти, навіть приховані', async () => {
    const user = await newUser();
    const excludedIngredients = [await idOf(user, 'Помідори'), await idOf(user, 'Куряче філе')];
    await user.put('/api/profile', { ...base, excludedIngredients });

    const { body } = await user.get('/api/dishes');
    const paste = body.find((d) => d.name === 'Паста з томатним соусом');
    expect(paste.safe).toBe(false);
    expect(paste.reasons.map((r) => r.path)).toContainEqual(['Томатна паста', 'Помідори']);

    const menu = (await user.post('/api/menu/generate')).body.menu;
    const names = menu.entries.flatMap((e) => e.dish.items.map((i) => i.name));
    for (const name of ['Помідори', 'Томатна паста', 'Куряче філе']) expect(names).not.toContain(name);
  }, 20000);

  it('при діабеті вимагає ліміт вуглеводів', async () => {
    const user = await newUser();
    const res = await user.put('/api/profile', { ...base, diabetes: true });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/ліміт вуглеводів/);
  });

  it.each([150, 200, 250])('при діабеті складає меню в межах %i г вуглеводів', async (limit) => {
    const user = await newUser({ diabetes: true, dailyCarbLimit: limit, mealsPerDay: 4 });
    const { status, body } = await user.post('/api/menu/generate');
    expect(status).toBe(201);
    for (let day = 0; day < 7; day += 1) {
      const entries = body.menu.entries.filter((e) => e.day === day);
      // +2 г на округлення поживності страв
      expect(entries.reduce((s, e) => s + e.dish.nutrition.carbs, 0)).toBeLessThanOrEqual(limit + 2);
      const names = entries.flatMap((e) => e.dish.items.map((i) => i.name));
      for (const name of ['Мед', 'Цукор', 'Родзинки', 'Гранола з горіхами']) expect(names).not.toContain(name);
    }
  }, 20000);
});

describe('норма калорій у меню', () => {
  it('меню повертає норму з профілю', async () => {
    const user = await newUser({ mealsPerDay: 2, dailyKcal: 2400 });
    const { body } = await user.post('/api/menu/generate');
    expect(body.menu.dailyKcal).toBe(2400);
  }, 20000);
});

describe('меню після зміни профілю', () => {
  const dayKcal = (menu) => menu.entries.filter((e) => e.day === 0)
    .reduce((sum, e) => sum + e.dish.nutrition.kcal, 0);

  it('порції рахуються за кількістю прийомів їжі в самому меню', async () => {
    const user = await newUser({ mealsPerDay: 5 });
    const before = (await user.post('/api/menu/generate')).body.menu;

    await user.put('/api/profile', { ...base, mealsPerDay: 2 });
    const after = (await user.get('/api/menu')).body.menu;

    expect(dayKcal(after)).toBe(dayKcal(before));
    expect(after.profileMeals).toBe(2);
  }, 20000);

  it('повертає поточний ліміт вуглеводів, щоб показати перевищення', async () => {
    const user = await newUser();
    await user.post('/api/menu/generate');
    await user.put('/api/profile', { ...base, dailyCarbLimit: 100 });

    expect((await user.get('/api/menu')).body.menu.dailyCarbLimit).toBe(100);
  }, 20000);
});

describe('молочний білок', () => {
  it('прибирає всі молочні страви, зокрема безлактозні', async () => {
    const user = await newUser({ allergens: ['milk'] });
    const { body } = await user.get('/api/dishes');
    const dairy = /молоко|кефір|йогурт|^сир|твердий сир|пармезан|фета|сметана|вершк|песто/i;
    const safeDairy = body.filter((d) => d.safe && d.items.some((i) => dairy.test(i.name)));

    expect(safeDairy.map((d) => d.name)).toEqual([]);
    expect((await user.post('/api/menu/generate')).status).toBe(201);
  }, 20000);

  it('гречана локшина вважається такою, що містить глютен', async () => {
    const user = await newUser({ allergens: ['gluten'] });
    const { body } = await user.get('/api/dishes');
    const noodles = body.filter((d) => d.items.some((i) => i.name === 'Гречана локшина'));

    expect(noodles.length).toBeGreaterThan(0);
    for (const d of noodles) expect(d.reasons.map((r) => r.ingredient)).toContain('Гречана локшина');
  });
});

describe('повторне складання меню', () => {
  const dishIds = (menu) => new Set(menu.entries.map((e) => e.dish.id));
  const shared = (a, b) => [...dishIds(a)].filter((id) => dishIds(b).has(id)).length / dishIds(b).size;

  it('дає помітно інше меню кілька разів поспіль і не виходить за бюджет', async () => {
    const user = await newUser({ weeklyBudget: 2000 });
    const menus = [];
    for (let i = 0; i < 4; i += 1) menus.push((await user.post('/api/menu/generate')).body.menu);

    for (let i = 1; i < menus.length; i += 1) {
      expect(menus[i].totalCost).toBeLessThanOrEqual(2000);
      expect(shared(menus[i - 1], menus[i])).toBeLessThan(0.5);
    }
    expect(shared(menus[0], menus[2])).toBeLessThan(0.6);
  }, 60000);
});

describe('необовʼязкові інгредієнти', () => {
  it('страва з виключеною цибулею лишається доступною без неї, і цибулю не купують', async () => {
    const user = await newUser();
    const { rows } = await db.query("SELECT id FROM ingredients WHERE name = 'Цибуля'");
    await user.put('/api/profile', { ...base, excludedIngredients: [rows[0].id] });

    const plov = (await user.get('/api/dishes')).body.find((d) => d.name === 'Плов з куркою');
    expect(plov.safe).toBe(true);
    expect(plov.removed).toEqual(['Цибуля']);
    expect(plov.items.map((i) => i.name)).not.toContain('Цибуля');

    const { body } = await user.post('/api/menu/generate');
    expect(body.menu.entries.every((e) => e.dish.items.every((i) => i.name !== 'Цибуля'))).toBe(true);
    const list = (await user.get('/api/shopping-list')).body;
    expect(list.items.map((i) => i.name)).not.toContain('Цибуля');
  });
});

describe('«Приготовано»', () => {
  it('списує продукти з комори один раз і не повертає їх у покупки', async () => {
    const user = await newUser();
    const { menu } = (await user.post('/api/menu/generate')).body;
    const entry = menu.entries[0];
    const before = (await user.get('/api/shopping-list')).body;
    const item = entry.dish.items.find((i) => i.name !== 'Вода');
    const { rows } = await db.query('SELECT id FROM ingredients WHERE name = $1', [item.name]);
    await user.post('/api/pantry', { ingredientId: rows[0].id, grams: item.grams + 25 });

    const res = await user.post(`/api/menu/entries/${entry.id}/cook`);

    expect(res.status).toBe(200);
    expect(res.body.used).toEqual([{ name: item.name, grams: item.grams }]);
    expect(res.body.menu.entries.find((e) => e.id === entry.id).cooked).toBe(true);
    expect((await user.get('/api/pantry')).body.map((p) => p.grams)).toEqual([25]);
    const after = (await user.get('/api/shopping-list')).body;
    expect(after.total).toBeLessThanOrEqual(before.total);

    expect((await user.post(`/api/menu/entries/${entry.id}/cook`)).status).toBe(409);
    expect((await user.put(`/api/menu/entries/${entry.id}`, { dishId: 1 })).status).toBe(409);
    expect((await user.get('/api/pantry')).body.map((p) => p.grams)).toEqual([25]);
  });

  it('скасування повертає списане з тими самими термінами, один раз', async () => {
    const user = await newUser();
    const { menu } = (await user.post('/api/menu/generate')).body;
    const entry = menu.entries[0];
    const [a, b] = entry.dish.items.filter((i) => i.name !== 'Вода');
    // Першого продукту вистачає з залишком, другий спишеться весь і зникне з комори
    for (const [item, grams, expiresAt] of [[a, a.grams + 25, null], [b, 5, '2099-01-01']]) {
      const { rows } = await db.query('SELECT id FROM ingredients WHERE name = $1', [item.name]);
      await user.post('/api/pantry', { ingredientId: rows[0].id, grams, expiresAt });
    }
    const contents = async () => (await user.get('/api/pantry')).body
      .map(({ name, grams, expiresAt }) => ({ name, grams, expiresAt }));
    const before = await contents();
    await user.post(`/api/menu/entries/${entry.id}/cook`);

    const res = await user.del(`/api/menu/entries/${entry.id}/cook`);

    expect(res.status).toBe(200);
    expect(res.body.menu.entries[0].cooked).toBe(false);
    expect(res.body.returned).toEqual([{ name: a.name, grams: a.grams }, { name: b.name, grams: 5 }]);
    expect(await contents()).toEqual(before);
    expect((await user.del(`/api/menu/entries/${entry.id}/cook`)).status).toBe(409);
    expect(await contents()).toEqual(before);
  });

  it('чужу страву позначити не можна', async () => {
    const owner = await newUser();
    const { menu } = (await owner.post('/api/menu/generate')).body;
    const other = await newUser();

    expect((await other.post(`/api/menu/entries/${menu.entries[0].id}/cook`)).status).toBe(404);
  });
});

describe('«Чому ця страва»', () => {
  it('показує, які продукти страви вже є вдома і які скоро зіпсуються', async () => {
    const user = await newUser();
    const { menu } = (await user.post('/api/menu/generate')).body;
    const { dish } = menu.entries[0];
    const [a, b] = dish.items.filter((i) => i.name !== 'Вода');
    const soon = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Kyiv' })
      .format(new Date(Date.now() + 86_400_000));
    for (const [item, expiresAt] of [[a, null], [b, soon]]) {
      const { rows } = await db.query('SELECT id FROM ingredients WHERE name = $1', [item.name]);
      await user.post('/api/pantry', { ingredientId: rows[0].id, grams: 5000, expiresAt });
    }

    const [first] = (await user.get('/api/menu')).body.menu.entries;

    expect(first.atHome).toEqual([a.name]);
    expect(first.expiring).toEqual([b.name]);
  });
});

describe('«Не пропонувати цю страву»', () => {
  it('прибирає страву з нового меню та замін і дозволяє повернути', async () => {
    const user = await newUser();
    const { menu } = (await user.post('/api/menu/generate')).body;
    const { dish } = menu.entries[0];

    expect((await user.put(`/api/dishes/${dish.id}/hidden`, { hidden: true })).status).toBe(204);

    const current = (await user.get('/api/menu')).body.menu.entries[0];
    expect(current.dish.hidden).toBe(true);
    const catalog = (await user.get('/api/dishes')).body;
    expect(catalog.filter((d) => d.hidden).map((d) => d.id)).toEqual([dish.id]);
    const other = menu.entries.find((e) => e.slot === menu.entries[0].slot && e.dish.id !== dish.id);
    const options = (await user.get(`/api/menu/entries/${other.id}/alternatives`)).body;
    expect(options.map((d) => d.id)).not.toContain(dish.id);
    expect((await user.put(`/api/menu/entries/${other.id}`, { dishId: dish.id })).status).toBe(422);
    const next = (await user.post('/api/menu/generate')).body.menu;
    expect(next.entries.map((e) => e.dish.id)).not.toContain(dish.id);

    await user.put(`/api/dishes/${dish.id}/hidden`, { hidden: false });
    expect((await user.get('/api/dishes')).body.filter((d) => d.hidden)).toEqual([]);
  });

  it('не стосується інших користувачів і перевіряє запит', async () => {
    const user = await newUser();
    const other = await newUser();
    await user.put('/api/dishes/1/hidden', { hidden: true });

    expect((await other.get('/api/dishes')).body.some((d) => d.hidden)).toBe(false);
    expect((await user.put('/api/dishes/999999/hidden', { hidden: true })).status).toBe(404);
    expect((await user.put('/api/dishes/1/hidden', {})).status).toBe(400);
  });

  it('пояснює, якщо меню не складається через прибрані страви', async () => {
    const user = await newUser();
    for (const d of (await user.get('/api/dishes')).body) {
      await user.put(`/api/dishes/${d.id}/hidden`, { hidden: true });
    }

    const res = await user.post('/api/menu/generate');

    expect(res.status).toBe(422);
    expect(res.body.error).toMatch('поверніть деякі');
  });
});

describe('«Що приготувати з того, що є»', () => {
  it('для кожної страви каже, чого бракує в коморі', async () => {
    const user = await newUser();
    const dish = (await user.get('/api/dishes')).body[0];
    const [first, ...rest] = dish.items.filter((i) => i.name !== 'Вода');
    const { rows } = await db.query('SELECT id FROM ingredients WHERE name = $1', [first.name]);
    await user.post('/api/pantry', { ingredientId: rows[0].id, grams: 5000 });

    const updated = (await user.get('/api/dishes')).body.find((d) => d.id === dish.id);

    expect(updated.pantry).toEqual({ have: 1, missing: rest.map((i) => i.name) });
  });
});

describe('старе меню', () => {
  it('не рахує продукти, термін яких уже минув', async () => {
    const user = await newUser();
    await user.post('/api/menu/generate');
    // Меню складене давно
    await db.query("UPDATE menus SET start_date = DATE '2000-01-01'");
    const before = (await user.get('/api/shopping-list')).body;

    const item = before.items[0];
    await user.post('/api/pantry', {
      ingredientId: item.ingredientId, grams: 100000, expiresAt: '2000-02-01',
    });
    const after = (await user.get('/api/shopping-list')).body;

    expect(after).toEqual(before);
  });
});
