import { describe, expect, it } from 'vitest';
import { expiryStatus, filterDishes } from '../src/food.js';

describe('expiryStatus', () => {
  const today = '2026-12-21';
  it('позначає прострочене', () => expect(expiryStatus('2026-12-20', today)).toBe('expired'));
  it('сьогодні та за 3 дні: скоро зіпсується', () => {
    expect(expiryStatus('2026-12-21', today)).toBe('soon');
    expect(expiryStatus('2026-12-24', today)).toBe('soon');
  });
  it('пізніше або без терміну: без позначки', () => {
    expect(expiryStatus('2026-12-25', today)).toBeNull();
    expect(expiryStatus(null, today)).toBeNull();
  });
});

describe('filterDishes', () => {
  const dishes = [
    { name: 'Борщ', mealTypes: ['lunch'], safe: true, items: [{ name: 'Буряк' }] },
    { name: 'Сирники', mealTypes: ['breakfast'], safe: false, items: [{ name: 'Сир кисломолочний' }] },
  ];
  const names = (filter) => filterDishes(dishes, filter).map((d) => d.name);

  it('без умов повертає все', () => expect(names({})).toEqual(['Борщ', 'Сирники']));
  it('шукає за назвою та інгредієнтом без огляду на регістр', () => {
    expect(names({ query: 'борщ' })).toEqual(['Борщ']);
    expect(names({ query: ' КИСЛОМ' })).toEqual(['Сирники']);
  });
  it('фільтрує за прийомом їжі та безпекою', () => {
    expect(names({ mealType: 'breakfast' })).toEqual(['Сирники']);
    expect(names({ safeOnly: true })).toEqual(['Борщ']);
  });
});
