import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { ALLERGENS, dishes, ingredients } from '../db/data.js';
import { applySchema, seedDatabase } from '../db/seed.js';

const byName = new Map(ingredients.map((i) => [i.name, i]));

describe('початкові дані', () => {
  it('містять щонайменше 80 інгредієнтів і 100 страв', () => {
    expect(ingredients.length).toBeGreaterThanOrEqual(80);
    expect(dishes.length).toBeGreaterThanOrEqual(100);
  });

  it.each(['breakfast', 'lunch', 'dinner', 'snack'])('мають 15+ страв типу %s', (type) => {
    expect(dishes.filter((d) => d.mealTypes.includes(type)).length).toBeGreaterThanOrEqual(15);
  });

  it('мають щонайменше 5 складених інгредієнтів', () => {
    expect(ingredients.filter((i) => i.parts.length > 0).length).toBeGreaterThanOrEqual(5);
  });

  it('мають покроковий рецепт для кожної страви', () => {
    for (const d of dishes) expect(d.steps.split('\n').length, d.name).toBeGreaterThanOrEqual(3);
  });

  it('не мають повторів назв', () => {
    expect(byName.size).toBe(ingredients.length);
    expect(new Set(dishes.map((d) => d.name)).size).toBe(dishes.length);
  });

  it('посилаються лише на наявні інгредієнти та відомі алергени', () => {
    for (const i of ingredients) {
      for (const part of i.parts) expect(byName.has(part), `${i.name}: ${part}`).toBe(true);
      for (const a of i.allergens) expect(ALLERGENS).toContain(a);
      expect(i.packGrams).toBeGreaterThan(0);
      expect(i.packPrice).toBeGreaterThanOrEqual(0);
    }
    for (const d of dishes) {
      expect(d.items.length, d.name).toBeGreaterThan(0);
      for (const item of d.items) {
        expect(byName.has(item.ingredient), `${d.name}: ${item.ingredient}`).toBe(true);
        expect(item.grams).toBeGreaterThan(0);
      }
    }
  });

  it('дають достатньо страв навіть без глютену й лактози', () => {
    const has = (name, set) => {
      const i = byName.get(name);
      return i.allergens.some((a) => set.includes(a)) || !i.compositionKnown
        || i.parts.some((p) => has(p, set));
    };
    const safe = dishes.filter((d) => !d.items.some((x) => has(x.ingredient, ['gluten', 'lactose'])));
    for (const type of ['breakfast', 'lunch', 'dinner', 'snack']) {
      expect(safe.filter((d) => d.mealTypes.includes(type)).length, type).toBeGreaterThanOrEqual(5);
    }
  });
});

describe('наповнення бази', () => {
  it('створює таблиці, записує дані й не дублює їх при повторному запуску', async () => {
    const db = new PGlite();
    await applySchema(db);
    await seedDatabase(db);
    await applySchema(db);
    await seedDatabase(db);

    const count = async (table) =>
      Number((await db.query(`SELECT count(*) AS n FROM ${table}`)).rows[0].n);

    expect(await count('ingredients')).toBe(ingredients.length);
    expect(await count('dishes')).toBe(dishes.length);
    expect(await count('dish_items')).toBe(dishes.flatMap((d) => d.items).length);
    expect(await count('ingredient_parts')).toBe(ingredients.flatMap((i) => i.parts).length);
  }, 30000);
});
