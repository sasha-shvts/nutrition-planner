import { describe, expect, it } from 'vitest';
import { dishes, ingredients } from '../db/data.js';
import { checkDish } from '../src/core/safety.js';

const make = (id, name, extra = {}) => ({
  id, name, allergens: [], compositionKnown: true, partIds: [], ...extra,
});
const toMap = (list) => new Map(list.map((i) => [i.id, i]));
const dishWith = (...ids) => ({ items: ids.map((ingredientId) => ({ ingredientId, grams: 10 })) });

const pantry = toMap([
  make(1, 'Песто', { partIds: [2, 3] }),
  make(2, 'Горіхи', { allergens: ['nuts'] }),
  make(3, 'Сир', { allergens: ['lactose'] }),
]);

describe('checkDish', () => {
  it('знаходить алерген усередині складеного продукту та показує шлях', () => {
    const result = checkDish(dishWith(1), pantry, ['nuts']);

    expect(result.safe).toBe(false);
    expect(result.reasons).toEqual([
      { ingredient: 'Горіхи', allergen: 'nuts', path: ['Песто', 'Горіхи'] },
    ]);
  });

  it('вважає страву безпечною, якщо заборонених алергенів немає', () => {
    expect(checkDish(dishWith(1), pantry, ['fish'])).toEqual({ safe: true, reasons: [] });
  });

  it('називає всі причини, а не лише першу', () => {
    const { reasons } = checkDish(dishWith(1), pantry, ['nuts', 'lactose']);

    expect(reasons.map((r) => r.allergen)).toEqual(['nuts', 'lactose']);
  });

  it('відхиляє продукт із невідомим складом навіть без заборон', () => {
    const map = toMap([make(1, 'Кубик', { compositionKnown: false })]);

    const result = checkDish(dishWith(1), map, []);

    expect(result.safe).toBe(false);
    expect(result.reasons[0].allergen).toBe('unknown');
  });

  it('відхиляє інгредієнт, якого немає в довіднику', () => {
    expect(checkDish(dishWith(99), pantry, []).reasons[0].allergen).toBe('unknown');
  });

  it('не зациклюється, якщо продукти містять один одного', () => {
    const map = toMap([make(1, 'А', { partIds: [2] }), make(2, 'Б', { partIds: [1] })]);

    const result = checkDish(dishWith(1), map, ['nuts']);

    expect(result.safe).toBe(false);
    expect(result.reasons[0]).toMatchObject({ allergen: 'unknown', path: ['А', 'Б', 'А'] });
  });

  it('не плутає спільну складову двох продуктів із циклом', () => {
    const map = toMap([
      make(1, 'Соус', { partIds: [3] }),
      make(2, 'Хліб', { partIds: [3] }),
      make(3, 'Сіль'),
    ]);

    expect(checkDish(dishWith(1, 2), map, ['nuts']).safe).toBe(true);
  });
});

describe('checkDish на справжніх даних', () => {
  const ids = new Map(ingredients.map((i, index) => [i.name, index + 1]));
  const byId = toMap(
    ingredients.map((i) => ({
      ...i, id: ids.get(i.name), partIds: i.parts.map((p) => ids.get(p)),
    })),
  );
  const check = (name, forbidden) => {
    const dish = dishes.find((d) => d.name === name);
    return checkDish(
      { items: dish.items.map((x) => ({ ingredientId: ids.get(x.ingredient) })) },
      byId,
      forbidden,
    );
  };

  it('бачить горіхи в пасті з песто', () => {
    const { reasons } = check('Паста з песто та куркою', ['nuts']);

    expect(reasons[0].path).toEqual(['Соус песто', 'Кедрові горіхи']);
  });

  it('бачить глютен у соєвому соусі', () => {
    const { reasons } = check('Креветки з овочами та рисом', ['gluten']);

    expect(reasons[0].path).toEqual(['Соєвий соус', 'Пшеничне борошно']);
  });

  it('відхиляє суп на бульйонному кубику', () => {
    expect(check('Суп на бульйонному кубику', []).safe).toBe(false);
  });
});
