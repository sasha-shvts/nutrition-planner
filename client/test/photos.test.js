import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dishes } from '../../server/db/data.js';
import { dishPhoto } from '../src/dishPhotos.js';

describe('фото страв', () => {
  it('кожна страва з бази має свій файл', () => {
    const paths = dishes.map((d) => dishPhoto(d.name));

    expect(paths.filter((p) => !p || !existsSync(`${import.meta.dirname}/../public${p}`))).toEqual([]);
    expect(new Set(paths).size).toBe(dishes.length);
  });

  it('для невідомої страви фото немає', () => {
    expect(dishPhoto('Нова страва')).toBeNull();
  });
});
