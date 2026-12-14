import { z } from 'zod';

import { serverEnvSchema, type ServerEnv } from '../validators/env.schema.js';

/** Nest token for the parsed server environment. */
export const SERVER_ENV = Symbol('SERVER_ENV');

export class EnvError extends Error {
  override readonly name = 'EnvError';
}

/** Parse `env` against the schema; throws `EnvError` listing every problem. */
export function parseServerEnv(env: NodeJS.ProcessEnv): ServerEnv {
  const result = serverEnvSchema.safeParse(env);
  if (!result.success) {
    throw new EnvError(`Invalid environment:\n${z.prettifyError(result.error)}`);
  }
  return { ...result.data, PUBLIC_BASE_URL: resolvePublicBaseUrl(result.data) };
}

/**
 * The configured URL without a trailing slash; else, in Vercel production, the
 * project's production domain; else undefined (links then use the request's host).
 */
function resolvePublicBaseUrl(env: ServerEnv): string | undefined {
  if (env.PUBLIC_BASE_URL) return env.PUBLIC_BASE_URL.replace(/\/+$/, '');
  if (env.VERCEL_ENV === 'production' && env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return undefined;
}

let cachedEnv: ServerEnv | undefined;

/** The server environment, parsed once per process. */
export function getServerEnv(): ServerEnv {
  cachedEnv ??= parseServerEnv(process.env);
  return cachedEnv;
}

export type { ServerEnv };
