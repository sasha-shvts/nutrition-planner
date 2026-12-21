import { describe, expect, it } from 'vitest';
import { pantryUsage } from '../src/core/usage.js';

const ingredientsById = new Map([
  [1, { id: 1, packPrice: 30 }],
  [2, { id: 2, packPrice: 40 }],
  [3, { id: 3, packPrice: 0 }],
]);
const dishesById = new Map([
  [10, { items: [{ ingredientId: 1, grams: 100 }, { ingredientId: 2, grams: 50 }, { ingredientId: 3, grams: 200 }] }],
]);
const lot = (ingredientId, grams, expiresAt = null) => ({ ingredientId, grams, expiresAt });
const entry = (day, extra = {}) => ({ day, dishId: 10, ...extra });
const usage = (entries, pantry) => pantryUsage(entries, dishesById, ingredientsById, pantry, '2026-12-21');

describe('pantryUsage', () => {
  it('розділяє продукти вдома і ті, що скоро зіпсуються', () => {
    const [first] = usage([entry(0)], [lot(1, 500), lot(2, 500, '2026-12-23'), lot(3, 999)]);

    expect(first).toEqual({ atHome: [1], expiring: [2] });
  });

  it('не позначає страву, якій запасу вже не лишилося', () => {
    const [monday, tuesday] = usage([entry(0), entry(1)], [lot(1, 100)]);

    expect(monday.atHome).toEqual([1]);
    expect(tuesday).toEqual({ atHome: [], expiring: [] });
  });

  it('рахує за днями меню, а приготовані пропускає', () => {
    const result = usage([entry(1), entry(0, { cooked: true })], [lot(1, 100)]);

    expect(result.map((u) => u.atHome)).toEqual([[1], []]);
  });
});
