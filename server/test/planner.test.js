import { describe, expect, it } from 'vitest';
import { dishes as dishData, ingredients as ingredientData } from '../db/data.js';
import { dishNutrition } from '../src/core/nutrition.js';
import { portionDish } from '../src/core/portion.js';
import { buildMenu } from '../src/core/planner.js';
import { checkDish } from '../src/core/safety.js';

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
  items: d.items.map((x) => ({ ingredientId: ids.get(x.ingredient), grams: x.grams })),
}));
const dishesById = new Map(dishes.map((d) => [d.id, d]));

const input = (profile = {}, extra = {}) => ({
  dishes,
  ingredientsById,
  pantry: [],
  today: '2026-12-21',
  profile: {
    allergens: [], dailyKcal: 2000, dailyCarbLimit: null, mealsPerDay: 3,
    weeklyBudget: 10000, ...profile,
  },
  ...extra,
});

function expectValid(menu, profile) {
  expect(menu.ok).toBe(true);
  expect(menu.entries).toHaveLength(7 * profile.mealsPerDay);
  const uses = new Map();
  for (const entry of menu.entries) {
    const dish = dishesById.get(entry.dishId);
    expect(dish.mealTypes).toContain(entry.slot.replace('snack2', 'snack'));
    expect(checkDish(dish, ingredientsById, profile.allergens).safe).toBe(true);
    uses.set(dish.id, (uses.get(dish.id) ?? 0) + 1);
  }
  expect(Math.max(...uses.values())).toBeLessThanOrEqual(3);
  for (let day = 0; day < 7; day += 1) {
    const today = menu.entries.filter((e) => e.day === day);
    expect(new Set(today.map((e) => e.dishId)).size).toBe(today.length);
  }
  expect(menu.totalCost).toBeLessThanOrEqual(profile.weeklyBudget);
}

describe('buildMenu', () => {
  it.each([3, 4])('складає тиждень із %i прийомами їжі', (mealsPerDay) => {
    const data = input({ mealsPerDay });

    expectValid(buildMenu(data), data.profile);
  });

  it('дотримується алергенів і ліміту вуглеводів', () => {
    const data = input({ allergens: ['gluten', 'lactose'], dailyCarbLimit: 180 });
    const menu = buildMenu(data);

    expectValid(menu, data.profile);
    for (let day = 0; day < 7; day += 1) {
      const carbs = menu.entries
        .filter((e) => e.day === day)
        .reduce((s, e) => {
          const dish = portionDish(dishesById.get(e.dishId), ingredientsById, data.profile);
          return s + dishNutrition(dish, ingredientsById).carbs;
        }, 0);
      expect(carbs).toBeLessThanOrEqual(180);
    }
  });

  it('повідомляє, для якого прийому їжі немає безпечних страв', () => {
    // єдиний залишений сніданок містить яйця
    const data = input({ allergens: ['eggs'] });
    data.dishes = dishes.filter(
      (d) => !d.mealTypes.includes('breakfast') || d.name === 'Омлет з помідорами',
    );

    expect(buildMenu(data)).toEqual({ ok: false, reason: 'no_safe_dish', slot: 'breakfast' });
  });

  it('повідомляє, якщо безпечних страв замало на тиждень', () => {
    const data = input();
    data.dishes = dishes.filter(
      (d) => !d.mealTypes.includes('breakfast') || d.name === 'Сирники',
    );

    expect(buildMenu(data)).toMatchObject({ ok: false, reason: 'not_enough_dishes', slot: 'breakfast' });
  });

  it('повідомляє про недосяжний ліміт вуглеводів', () => {
    expect(buildMenu(input({ dailyCarbLimit: 5 }))).toMatchObject({ ok: false, reason: 'carb_limit' });
  });

  it('повідомляє про замалий бюджет і найменшу знайдену суму', () => {
    const menu = buildMenu(input({ weeklyBudget: 1 }));

    expect(menu).toMatchObject({ ok: false, reason: 'budget' });
    expect(menu.minCost).toBeGreaterThan(1);
  });

  it('для того самого входу дає той самий результат', () => {
    expect(buildMenu(input())).toEqual(buildMenu(input()));
  });

  it('порціями наближає кожен день до норми калорій', () => {
    const data = input();
    const menu = buildMenu(data);

    for (let day = 0; day < 7; day += 1) {
      const kcal = menu.entries
        .filter((e) => e.day === day)
        .reduce((s, e) => {
          const dish = portionDish(dishesById.get(e.dishId), ingredientsById, data.profile);
          return s + dishNutrition(dish, ingredientsById).kcal;
        }, 0);
      expect(kcal).toBeGreaterThan(1750);
      expect(kcal).toBeLessThan(2250);
    }
  });

  it('використовує те, що є в коморі', () => {
    const buckwheat = ids.get('Гречка');
    const pantry = [{ ingredientId: buckwheat, grams: 800, expiresAt: '2026-12-31' }];
    const uses = (menu) => menu.entries.filter((e) =>
      dishesById.get(e.dishId).items.some((x) => x.ingredientId === buckwheat)).length;

    expect(uses(buildMenu(input({}, { pantry })))).toBeGreaterThan(uses(buildMenu(input())));
  });

  // Дні, у які та сама страва стоїть і наступного дня
  const inARow = (menu) => menu.entries.filter((e) =>
    menu.entries.some((o) => o.day === e.day + 1 && o.dishId === e.dishId));

  it.each([[2000, 3], [2000, 5]])(
    'за бюджету %i грн і %i прийомів не ставить страву два дні поспіль',
    (weeklyBudget, mealsPerDay) => {
      const data = input({ weeklyBudget, mealsPerDay });
      const first = buildMenu(data);
      const second = buildMenu({ ...data, recent: new Set(first.entries.map((e) => e.dishId)) });

      for (const menu of [first, second]) {
        expectValid(menu, data.profile);
        expect(inARow(menu)).toEqual([]);
      }
    },
  );

  it.each([[2000, 3], [1500, 3], [2000, 5]])(
    'за бюджету %i грн і %i прийомів не чергує ті самі страви: кожна не більше 2 разів',
    (weeklyBudget, mealsPerDay) => {
      const data = input({ weeklyBudget, mealsPerDay });
      const first = buildMenu(data);
      const second = buildMenu({ ...data, recent: new Set(first.entries.map((e) => e.dishId)) });

      for (const menu of [first, second]) {
        const uses = {};
        for (const { dishId } of menu.entries) uses[dishId] = (uses[dishId] ?? 0) + 1;
        expect(Math.max(...Object.values(uses))).toBeLessThanOrEqual(2);
      }
    },
  );

  it('складає меню й тоді, коли без повторів не вкластися в бюджет', () => {
    const { minCost } = buildMenu(input({ weeklyBudget: 1 }));
    const data = input({ weeklyBudget: Math.ceil(minCost) });

    expectValid(buildMenu(data), data.profile);
  });
});
