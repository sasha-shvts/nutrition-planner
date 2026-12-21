import { describe, expect, it } from 'vitest';
import { calorieNorm, carbRange } from '../src/calories.js';

const man = { sex: 'male', age: '30', height: '180', weight: '80', activity: '1.55' };

describe('calorieNorm', () => {
  it('рахує за формулою Міффліна–Сан Жеора з коефіцієнтом активності', () => {
    // 10*80 + 6,25*180 - 5*30 + 5 = 1780; ×1,55 = 2759
    expect(calorieNorm(man)).toBe(2760);
    // 10*60 + 6,25*165 - 5*25 - 161 = 1345,25; ×1,2 = 1614,3
    expect(calorieNorm({ sex: 'female', age: '25', height: '165', weight: '60', activity: '1.2' })).toBe(1610);
  });

  it('не рахує з порожніми чи нереальними даними', () => {
    for (const wrong of [{ age: '' }, { age: '15' }, { age: '90' }, { height: '50' }, { weight: '500' }]) {
      expect(calorieNorm({ ...man, ...wrong })).toBeNull();
    }
  });

  it('не підставляє норму, нижчу за дозволену в профілі', () => {
    expect(calorieNorm({ sex: 'female', age: '78', height: '130', weight: '40', activity: '1.2' })).toBeNull();
  });
});

describe('carbRange', () => {
  it('45–65% калорій, по 4 ккал на грам, до десятків', () => {
    expect(carbRange(1850)).toEqual({ min: 210, max: 300 });
    expect(carbRange(2000)).toEqual({ min: 230, max: 330 });
  });
});
