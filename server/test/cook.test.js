import { describe, expect, it } from 'vitest';
import { consumePantry } from '../src/core/cook.js';
import { shoppingList } from '../src/core/shopping.js';

const lot = (id, ingredientId, grams, expiresAt = null) => ({ id, ingredientId, grams, expiresAt });

describe('consumePantry', () => {
  it('спершу списує те, що псується раніше', () => {
    const pantry = [lot(1, 7, 500), lot(2, 7, 100, '2026-12-23')];

    expect(consumePantry(pantry, [{ ingredientId: 7, grams: 150 }], '2026-12-21')).toEqual({
      changes: [{ id: 2, grams: 0 }, { id: 1, grams: 450 }],
      used: [{ ingredientId: 7, grams: 150 }],
      taken: [
        { ingredientId: 7, grams: 100, expiresAt: '2026-12-23' },
        { ingredientId: 7, grams: 50, expiresAt: null },
      ],
    });
  });

  it('списує лише те, що є, і не чіпає прострочене', () => {
    const pantry = [lot(1, 7, 40), lot(2, 8, 300, '2026-12-01')];
    const items = [{ ingredientId: 7, grams: 150 }, { ingredientId: 8, grams: 100 }];

    expect(consumePantry(pantry, items, '2026-12-21')).toEqual({
      changes: [{ id: 1, grams: 0 }],
      used: [{ ingredientId: 7, grams: 40 }],
      taken: [{ ingredientId: 7, grams: 40, expiresAt: null }],
    });
  });
});

describe('shoppingList і приготовані страви', () => {
  it('не просить купувати продукти для вже приготованого', () => {
    const ingredientsById = new Map([[1, { id: 1, packGrams: 400, packPrice: 30 }]]);
    const dishesById = new Map([[10, { id: 10, items: [{ ingredientId: 1, grams: 350 }] }]]);
    const entries = [{ day: 0, dishId: 10, cooked: true }, { day: 1, dishId: 10 }];

    expect(shoppingList(entries, dishesById, ingredientsById, [], '2026-12-21').items)
      .toEqual([{ ingredientId: 1, neededGrams: 350, packs: 1, cost: 30 }]);
  });
});
