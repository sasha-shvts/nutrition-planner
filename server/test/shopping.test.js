import { describe, expect, it } from 'vitest';
import { shoppingList } from '../src/core/shopping.js';

const ingredientsById = new Map([
  [1, { id: 1, packGrams: 400, packPrice: 30 }],
  [2, { id: 2, packGrams: 1000, packPrice: 0 }],
]);
const dishesById = new Map([
  [10, { id: 10, items: [{ ingredientId: 1, grams: 350 }, { ingredientId: 2, grams: 100 }] }],
]);
const entries = [{ day: 0, dishId: 10 }, { day: 4, dishId: 10 }];
const list = (pantry) => shoppingList(entries, dishesById, ingredientsById, pantry, '2026-12-21');

describe('shoppingList', () => {
  it('віднімає запаси й округлює до цілих упаковок', () => {
    expect(list([{ ingredientId: 1, grams: 200, expiresAt: null }])).toEqual({
      items: [{ ingredientId: 1, neededGrams: 500, packs: 2, cost: 60 }],
      total: 60,
    });
  });

  it('не показує позицію, якщо запасів вистачає', () => {
    expect(list([{ ingredientId: 1, grams: 700, expiresAt: null }])).toEqual({
      items: [], total: 0,
    });
  });

  it('не витрачає продукт після закінчення його терміну', () => {
    // термін до 23.12: на перший день вистачає, на п’ятий продукт уже непридатний
    const result = list([{ ingredientId: 1, grams: 700, expiresAt: '2026-12-23' }]);

    expect(result.items[0].neededGrams).toBe(350);
  });
});
