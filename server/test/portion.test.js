import { describe, expect, it } from 'vitest';
import { portionDish, portionFor } from '../src/core/portion.js';

describe('portionFor', () => {
  it('підбирає коефіцієнт із кроком 0,25', () => {
    expect(portionFor(500, 500)).toBe(1);
    expect(portionFor(430, 667)).toBe(1.5);
    expect(portionFor(552, 667)).toBe(1.25);
  });
  it('тримається в межах від 0,75 до 2', () => {
    expect(portionFor(600, 250)).toBe(0.75);
    expect(portionFor(100, 667)).toBe(2);
  });
  it('страву без калорій не змінює', () => expect(portionFor(0, 500)).toBe(1));
});

describe('portionDish', () => {
  it('перераховує грами під норму і не змінює оригінал', () => {
    const ingredientsById = new Map([[1, { kcal: 100, protein: 0, fat: 0, carbs: 0 }]]);
    const dish = { id: 5, items: [{ ingredientId: 1, grams: 210 }] };

    const scaled = portionDish(dish, ingredientsById, { dailyKcal: 900, mealsPerDay: 3 });

    expect(scaled.portion).toBe(1.5);
    expect(scaled.items).toEqual([{ ingredientId: 1, grams: 315 }]);
    expect(dish.items[0].grams).toBe(210);
  });
});
