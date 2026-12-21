import { describe, expect, it } from 'vitest';
import { createLimiter } from '../src/limiter.js';

describe('createLimiter', () => {
  it('після 10 спроб просить зачекати, а за 15 хвилин знову пускає', () => {
    let time = 0;
    const limiter = createLimiter({ now: () => time });
    for (let i = 0; i < 10; i += 1) expect(limiter.hit('a')).toBe(0);

    expect(limiter.hit('a')).toBe(15);
    expect(limiter.hit('b')).toBe(0);
    time = 14 * 60_000 + 1;
    expect(limiter.hit('a')).toBe(1);
    time = 15 * 60_000;
    expect(limiter.hit('a')).toBe(0);
  });

  it('вдалий вхід обнуляє лічильник', () => {
    const limiter = createLimiter();
    for (let i = 0; i < 10; i += 1) limiter.hit('a');
    limiter.reset('a');

    expect(limiter.hit('a')).toBe(0);
  });
});
