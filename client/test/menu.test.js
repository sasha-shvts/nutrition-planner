import { describe, expect, it } from 'vitest';
import { dayTitle, money, sumNutrition } from '../src/food.js';

describe('меню', () => {
  it('підсумовує поживність за день', () => {
    const entries = [
      { dish: { nutrition: { kcal: 300, protein: 10, fat: 5, carbs: 40 } } },
      { dish: { nutrition: { kcal: 500, protein: 30, fat: 15, carbs: 50 } } },
    ];
    expect(sumNutrition(entries)).toEqual({ kcal: 800, protein: 40, fat: 20, carbs: 90 });
  });
  it('називає день за датою початку, зокрема через межу року', () => {
    expect(dayTitle('2026-12-21', 0)).toBe('Понеділок, 21.12');
    expect(dayTitle('2026-12-28', 4)).toBe('Пʼятниця, 01.01');
  });
  it('пише суму в гривнях', () => expect(money(1995.5)).toMatch(/^1\s995,5 грн$/));
});
