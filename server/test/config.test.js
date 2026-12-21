import { describe, expect, it } from 'vitest';
import { connectionConfig } from '../db/config.js';

describe('connectionConfig', () => {
  it('вмикає перевірку сертифіката', () => {
    const { connectionString } = connectionConfig('postgresql://u:p@host/db?sslmode=require');
    expect(connectionString).toBe('postgresql://u:p@host/db?sslmode=verify-full');
  });

  it.each([undefined, '', "psql 'postgresql://u:p@host/db'"])('відхиляє %s', (url) => {
    expect(() => connectionConfig(url)).toThrow('DATABASE_URL');
  });
});
