import { describe, expect, it } from 'vitest';
import { ingredients } from '../db/data.js';
import { categoryOf } from '../src/categories.js';

describe('відділи для списку покупок', () => {
  it('кожен інгредієнт має свій відділ', () => {
    expect(ingredients.filter((i) => categoryOf(i.name) === 'Інше').map((i) => i.name)).toEqual([]);
  });
});
