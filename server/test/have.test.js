import { describe, expect, it } from 'vitest';
import { pantryMatch } from '../src/core/have.js';

const items = [{ name: 'Гречка', grams: 70 }, { name: 'Цибуля', grams: 40 }, { name: 'Вода', grams: 150 }];
const lot = (name, grams, expiresAt = null) => ({ name, grams, expiresAt });
const match = (pantry) => pantryMatch(items, pantry, '2026-12-21');

describe('pantryMatch', () => {
  it('рахує, що є вдома і чого бракує; воду не враховує', () => {
    expect(match([lot('Гречка', 500)])).toEqual({ have: 1, missing: ['Цибуля'] });
  });

  it('складає кілька записів, а замалу кількість вважає нестачею', () => {
    expect(match([lot('Гречка', 40), lot('Гречка', 30), lot('Цибуля', 10)]))
      .toEqual({ have: 1, missing: ['Цибуля'] });
  });

  it('прострочене не рахує', () => {
    expect(match([lot('Гречка', 500, '2026-12-20')])).toEqual({ have: 0, missing: ['Гречка', 'Цибуля'] });
  });
});
