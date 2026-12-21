import { describe, expect, it } from 'vitest';
import { dayTitle, money, sumNutrition, weekRows } from '../src/food.js';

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

describe('weekRows', () => {
  it('складає по рядку на кожен день із сумою калорій', () => {
    const entry = (day, slot, name, kcal) => ({
      day, slot, dish: { name, portion: 1, nutrition: { kcal, protein: 1, fat: 1, carbs: 1 } },
    });
    const rows = weekRows({
      startDate: '2026-12-21',
      entries: [entry(0, 'breakfast', 'Каша', 300), entry(0, 'dinner', 'Суп', 400), entry(1, 'breakfast', 'Омлет', 250)],
    });

    expect(rows).toHaveLength(7);
    expect(rows[0].title).toBe('Понеділок, 21.12');
    expect(rows[0].entries.map((e) => e.dish.name)).toEqual(['Каша', 'Суп']);
    expect(rows[0].kcal).toBe(700);
    expect(rows[1].kcal).toBe(250);
  });
});
