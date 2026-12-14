import { describe, expect, it } from 'vitest';

import { EnvError, parseServerEnv } from '../../src/config/env.js';

const VALID = {
  DATABASE_URL: 'postgresql://app:app@localhost:5434/checkout',
  STRIPE_SECRET_KEY: 'sk_test_abc',
  STRIPE_PUBLISHABLE_KEY: 'pk_test_abc',
};

describe('parseServerEnv', () => {
  it('accepts test keys and applies defaults', () => {
    const env = parseServerEnv({ ...VALID });
    expect(env.STRIPE_SECRET_KEY).toBe('sk_test_abc');
    expect(env.PORT).toBe(3000);
    expect(env.PUBLIC_BASE_URL).toBeUndefined();
  });

  it('treats an empty PUBLIC_BASE_URL as unset, as in .env.example', () => {
    expect(parseServerEnv({ ...VALID, PUBLIC_BASE_URL: '' }).PUBLIC_BASE_URL).toBeUndefined();
  });

  it('uses the Vercel production domain only in production', () => {
    const vercel = { ...VALID, VERCEL_PROJECT_PRODUCTION_URL: 'demo.vercel.app' };
    expect(parseServerEnv({ ...vercel, VERCEL_ENV: 'production' }).PUBLIC_BASE_URL).toBe(
      'https://demo.vercel.app'
    );
    expect(parseServerEnv({ ...vercel, VERCEL_ENV: 'preview' }).PUBLIC_BASE_URL).toBeUndefined();
  });

  it('accepts a restricted test key', () => {
    expect(() => parseServerEnv({ ...VALID, STRIPE_SECRET_KEY: 'rk_test_abc' })).not.toThrow();
  });

  it.each([
    ['STRIPE_SECRET_KEY', 'sk_live_abc'],
    ['STRIPE_SECRET_KEY', 'rk_live_abc'],
    ['STRIPE_PUBLISHABLE_KEY', 'pk_live_abc'],
  ])('rejects live key %s=%s', (name, value) => {
    expect(() => parseServerEnv({ ...VALID, [name]: value })).toThrow(/live key/);
  });

  it.each(['STRIPE_SECRET_KEY', 'STRIPE_PUBLISHABLE_KEY', 'DATABASE_URL'])(
    'rejects a missing %s',
    (name) => {
      const env: NodeJS.ProcessEnv = { ...VALID };
      delete env[name];
      expect(() => parseServerEnv(env)).toThrow(EnvError);
    }
  );

  it('rejects a key that is not a test key', () => {
    expect(() => parseServerEnv({ ...VALID, STRIPE_SECRET_KEY: 'whsec_abc' })).toThrow(/test key/);
  });

  it('prefers PUBLIC_BASE_URL and trims the trailing slash', () => {
    const env = parseServerEnv({
      ...VALID,
      PUBLIC_BASE_URL: 'https://demo.example.com/',
      VERCEL_PROJECT_PRODUCTION_URL: 'other.vercel.app',
    });
    expect(env.PUBLIC_BASE_URL).toBe('https://demo.example.com');
  });
});
