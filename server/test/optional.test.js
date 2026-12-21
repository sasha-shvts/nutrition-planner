import { describe, expect, it } from 'vitest';
import { dishes as dishData, ingredients as ingredientData } from '../db/data.js';
import { optionalPairs } from '../db/optional.js';
import { buildMenu } from '../src/core/planner.js';
import { bannedIngredients, checkDish, withoutBanned } from '../src/core/safety.js';

const ids = new Map(ingredientData.map((i, n) => [i.name, n + 1]));
const ingredientsById = new Map(
  ingredientData.map((i) => [
    ids.get(i.name),
    { ...i, id: ids.get(i.name), partIds: i.parts.map((p) => ids.get(p)) },
  ]),
);
const dishes = dishData.map((d, n) => ({
  ...d,
  id: n + 1,
  items: d.items.map((x) => ({
    ingredientId: ids.get(x.ingredient), grams: x.grams, optional: x.optional,
  })),
}));
const byName = (name) => dishes.find((d) => d.name === name);
const adapt = (name, profile) => {
  const banned = bannedIngredients(profile, ingredientsById);
  return withoutBanned(byName(name), ingredientsById, profile.allergens ?? [], banned);
};

describe('список необовʼязкових інгредієнтів', () => {
  it('посилається лише на інгредієнти, які справді є у страві', () => {
    for (const { dish, ingredient } of optionalPairs) {
      const found = dishData.find((d) => d.name === dish)?.items.find((i) => i.ingredient === ingredient);
      expect(found, `${dish}: ${ingredient}`).toBeDefined();
      expect(found.optional).toBe(true);
    }
  });

  it('лишає в кожній страві принаймні два обовʼязкові інгредієнти', () => {
    for (const d of dishData) {
      expect(d.items.filter((i) => !i.optional).length, d.name).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('withoutBanned', () => {
  const onion = ids.get('Цибуля');

  it('прибирає виключений необовʼязковий інгредієнт і називає його', () => {
    const dish = adapt('Плов з куркою', { excludedIngredients: [onion] });

    expect(dish.removed).toEqual(['Цибуля']);
    expect(dish.items.map((i) => i.ingredientId)).not.toContain(onion);
    expect(checkDish(dish, ingredientsById, [], new Map([[onion, 'excluded']])).safe).toBe(true);
  });

  it('прибирає необовʼязковий алерген', () => {
    const dish = adapt('Омлет з помідорами', { allergens: ['milk'] });

    expect(dish.removed).toContain('Молоко');
  });

  it('не чіпає основу страви: вона лишається небезпечною', () => {
    const dish = adapt('Омлет з помідорами', { allergens: ['eggs'] });

    expect(dish.removed).toEqual([]);
    expect(checkDish(dish, ingredientsById, ['eggs']).safe).toBe(false);
  });

  it('без обмежень нічого не змінює', () => {
    const dish = adapt('Плов з куркою', {});

    expect(dish.removed).toEqual([]);
    expect(dish.items).toHaveLength(byName('Плов з куркою').items.length);
  });

  it('повторне застосування не губить перелік прибраного', () => {
    const once = adapt('Плов з куркою', { excludedIngredients: [onion] });
    const twice = withoutBanned(once, ingredientsById, [], new Map([[onion, 'excluded']]));

    expect(twice.removed).toEqual(['Цибуля']);
  });
});

describe('меню без цибулі', () => {
  it('бере й страви з цибулею, але без неї', () => {
    const onion = ids.get('Цибуля');
    const menu = buildMenu({
      dishes, ingredientsById, pantry: [], today: '2026-12-21',
      profile: {
        allergens: [], excludedIngredients: [onion], dailyKcal: 2000, dailyCarbLimit: null,
        mealsPerDay: 3, weeklyBudget: 10000,
      },
    });
    const withOnion = new Set(dishes.filter((d) => d.items.some((i) => i.ingredientId === onion)).map((d) => d.id));

    expect(menu.ok).toBe(true);
    expect(menu.entries.some((e) => withOnion.has(e.dishId))).toBe(true);
  });
});
