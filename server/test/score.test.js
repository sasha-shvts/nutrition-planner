import { describe, expect, it } from 'vitest';
import { dishNutrition } from '../src/core/nutrition.js';
import { scoreDish, WEIGHTS } from '../src/core/score.js';

const ingredient = (id, extra = {}) => ({
  id, kcal: 100, protein: 10, fat: 5, carbs: 20, packGrams: 100, packPrice: 20, ...extra,
});
const ingredientsById = new Map(
  [ingredient(1), ingredient(2), ingredient(3, { kcal: 0, packPrice: 0 })].map((i) => [i.id, i]),
);
const dish = { items: [{ ingredientId: 1, grams: 200 }] };
const context = (extra = {}) => ({
  ingredientsById,
  pantry: [],
  profile: { dailyKcal: 600, mealsPerDay: 3, weeklyBudget: 2100 },
  timesUsed: 0,
  today: '2026-12-21',
  ...extra,
});
const stock = (ingredientId, grams, expiresAt = null) => ({ ingredientId, grams, expiresAt });

describe('dishNutrition', () => {
  it('перераховує значення на 100 г у вагу страви', () => {
    expect(dishNutrition(dish, ingredientsById)).toEqual({
      kcal: 200, protein: 20, fat: 10, carbs: 40,
    });
  });
});

describe('scoreDish', () => {
  it('дає 1 за калорійність, рівну цільовій на прийом їжі', () => {
    expect(scoreDish(dish, context()).nutrition).toBe(1);
  });

  it('повна комора дає pantry 1 і cost 1', () => {
    const score = scoreDish(dish, context({ pantry: [stock(1, 500)] }));

    expect(score.pantry).toBe(1);
    expect(score.cost).toBe(1);
  });

  it('рахує вартість лише того, чого бракує', () => {
    // бракує 100 г по 20 грн, бюджет на страву 2100 / 21 = 100 грн
    expect(scoreDish(dish, context({ pantry: [stock(1, 100)] })).cost).toBeCloseTo(0.8);
  });

  it('не враховує прострочений продукт, а той, що спливає сьогодні, враховує', () => {
    expect(scoreDish(dish, context({ pantry: [stock(1, 500, '2026-12-20')] })).pantry).toBe(0);
    expect(scoreDish(dish, context({ pantry: [stock(1, 500, '2026-12-21')] })).pantry).toBe(1);
  });

  it('вдвічі цінує продукт, який скоро зіпсується', () => {
    const two = { items: [{ ingredientId: 1, grams: 100 }, { ingredientId: 2, grams: 100 }] };

    const soon = scoreDish(two, context({ pantry: [stock(1, 100, '2026-12-24')] }));
    const later = scoreDish(two, context({ pantry: [stock(1, 100, '2026-12-25')] }));

    expect(soon.pantry).toBeCloseTo(2 / 3);
    expect(later.pantry).toBeCloseTo(1 / 2);
  });

  it('не зважає на безкоштовні інгредієнти, як-от вода', () => {
    const soup = { items: [...dish.items, { ingredientId: 3, grams: 300 }] };

    expect(scoreDish(soup, context({ pantry: [stock(1, 200)] })).pantry).toBe(1);
  });

  it('знижує variety для повторів', () => {
    expect(scoreDish(dish, context({ timesUsed: 1 })).variety).toBe(0.5);
  });

  it('складає підсумок із вагами 0.35, 0.30, 0.20, 0.15', () => {
    const score = scoreDish(dish, context({ pantry: [stock(1, 200)] }));

    expect(WEIGHTS).toEqual({ nutrition: 0.35, pantry: 0.3, cost: 0.2, variety: 0.15 });
    expect(score.total).toBeCloseTo(1);
  });
});
