import { z } from 'zod';

const LIVE_KEY = /^(sk|rk|pk)_live_/;

const optionalString = z
  .string()
  .trim()
  .transform((value) => value || undefined)
  .optional();

function stripeTestKey(name: string, testPrefixes: readonly string[]) {
  return z
    .string({ error: `${name} is not set. Copy .env.example to .env and fill in test keys.` })
    .trim()
    .min(1, `${name} is not set. Copy .env.example to .env and fill in test keys.`)
    .refine((value) => !LIVE_KEY.test(value), {
      message: `${name} is a live key. This demo runs in Stripe test mode only.`,
    })
    .refine((value) => LIVE_KEY.test(value) || testPrefixes.some((p) => value.startsWith(p)), {
      message: `${name} must be a test key (${testPrefixes.join(' or ')}).`,
    });
}

/**
 * Server environment. Parsed once at startup: a missing or live Stripe key, or
 * a missing database URL, stops the server before it serves a request.
 */
export const serverEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent']).default('info'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.url({
    protocol: /^postgres(ql)?$/,
    error: 'DATABASE_URL must be a postgres:// URL.',
  }),
  STRIPE_SECRET_KEY: stripeTestKey('STRIPE_SECRET_KEY', ['sk_test_', 'rk_test_']),
  STRIPE_PUBLISHABLE_KEY: stripeTestKey('STRIPE_PUBLISHABLE_KEY', ['pk_test_']),
  PUBLIC_BASE_URL: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.url({ protocol: /^https?$/ }).optional()
  ),
  VERCEL_ENV: optionalString,
  VERCEL_PROJECT_PRODUCTION_URL: optionalString,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;
