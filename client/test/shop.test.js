import { describe, expect, it } from 'vitest';
import { amountText, boughtItems, groupByCategory, startDay } from '../src/food.js';

describe('список покупок і дні', () => {
  it('яйця пише в штуках, решту в грамах', () => {
    expect(amountText({ name: 'Яйця', neededGrams: 342, packs: 1, packGrams: 550 }))
      .toBe('потрібно ≈ 7 шт. · упаковок: 1 по 10 шт.');
    expect(amountText({ name: 'Гречка', neededGrams: 210, packs: 1, packGrams: 800 }))
      .toBe('потрібно 210 г · упаковок: 1 по 800 г');
  });
  it('групує за відділами, зберігаючи порядок', () => {
    const items = [{ category: 'А', name: 'x' }, { category: 'А', name: 'y' }, { category: 'Б', name: 'z' }];
    expect(groupByCategory(items).map(([c, list]) => [c, list.length])).toEqual([['А', 2], ['Б', 1]]);
  });
  it('відкриває сьогоднішній день меню, інакше перший', () => {
    expect(startDay('2026-12-21', '2026-12-23')).toBe(2);
    expect(startDay('2026-12-21', '2027-01-05')).toBe(0);
    expect(startDay('2026-12-21', '2026-12-20')).toBe(0);
  });
});

describe('boughtItems', () => {
  it('бере лише позначене і рахує цілими упаковками', () => {
    const items = [
      { ingredientId: 1, neededGrams: 210, packs: 1, packGrams: 800 },
      { ingredientId: 2, neededGrams: 900, packs: 2, packGrams: 500 },
    ];
    expect(boughtItems(items, ['2:900', '1:999'])).toEqual([{ ingredientId: 2, grams: 1000 }]);
  });
});
