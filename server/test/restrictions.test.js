import { describe, expect, it } from 'vitest';
import { bannedIngredients, checkDish } from '../src/core/safety.js';

const ing = (id, name, partIds = []) => [id, { id, name, allergens: [], compositionKnown: true, partIds }];
const ingredientsById = new Map([
  ing(1, 'Мед'), ing(2, 'Гранола', [1]), ing(3, 'Яблуко'), ing(4, 'Цукор'), ing(5, 'Родзинки'),
]);
const dish = (...ids) => ({ items: ids.map((ingredientId) => ({ ingredientId, grams: 50 })) });
const check = (d, profile) =>
  checkDish(d, ingredientsById, [], bannedIngredients(profile, ingredientsById));

describe('власні виключення та діабет', () => {
  it('знаходить виключений продукт у складі іншого', () => {
    const result = check(dish(2), { excludedIngredients: [1] });
    expect(result.safe).toBe(false);
    expect(result.reasons).toEqual([{ ingredient: 'Мед', allergen: 'excluded', path: ['Гранола', 'Мед'] }]);
  });

  it('при діабеті не пропускає мед, цукор і родзинки', () => {
    for (const id of [1, 2, 4, 5]) expect(check(dish(id), { diabetes: true }).safe).toBe(false);
    expect(check(dish(3), { diabetes: true }).reasons).toEqual([]);
  });

  it('без обмежень нічого не забороняє', () => {
    expect(check(dish(1, 2, 4, 5), { excludedIngredients: [], diabetes: false }).safe).toBe(true);
  });
});
