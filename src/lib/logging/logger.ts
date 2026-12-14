import { pino, type Logger as PinoLogger, type LoggerOptions as PinoLoggerOptions } from 'pino';

import { getLogContext } from './log-context.js';

export type LogLevel = 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal';
export type LogFields = Record<string, unknown>;

/** Level methods take `(message, fields?)`: message first, unlike raw pino. */
export type Logger = Record<LogLevel, (message: string, fields?: LogFields) => void> & {
  child: (fields: LogFields) => Logger;
};

/**
 * Masked by pino `redact`. `client_secret` and `clientSecret` cover the
 * PaymentIntent secret the checkout page receives; `email` covers anything a
 * payer typed into Link.
 */
const REDACT_KEYS = [
  'authorization',
  'cookie',
  'password',
  'token',
  'secret',
  'client_secret',
  'clientSecret',
  'apiKey',
  'email',
  'phone',
];
const REDACT_PATHS = [...REDACT_KEYS, ...REDACT_KEYS.map((key) => `*.${key}`)];

export function buildPinoOptions({
  level,
  isDev,
}: {
  level?: string | undefined;
  isDev?: boolean;
}): PinoLoggerOptions {
  return {
    level: level ?? 'info',
    base: undefined,
    redact: { paths: REDACT_PATHS, censor: '[REDACTED]' },
    mixin: () => getLogContext(),
    ...(isDev ? prettyTransport() : {}),
  };
}

/** `pino-pretty` is a dev dependency; without it, development logs plain JSON. */
function prettyTransport(): Pick<PinoLoggerOptions, 'transport'> {
  try {
    const { createRequire } = process.getBuiltinModule('node:module');
    const target = createRequire(import.meta.url).resolve('pino-pretty');
    return { transport: { target, options: { colorize: true } } };
  } catch {
    return {};
  }
}

export function wrapPino(p: PinoLogger): Logger {
  return {
    trace: (message, fields) => p.trace(fields ?? {}, message),
    debug: (message, fields) => p.debug(fields ?? {}, message),
    info: (message, fields) => p.info(fields ?? {}, message),
    warn: (message, fields) => p.warn(fields ?? {}, message),
    error: (message, fields) => p.error(fields ?? {}, message),
    fatal: (message, fields) => p.fatal(fields ?? {}, message),
    child: (fields) => wrapPino(p.child(fields)),
  };
}

const root = pino(
  buildPinoOptions({
    level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'test' ? 'silent' : undefined),
    isDev: process.env.NODE_ENV === 'development',
  })
);

export function createLogger(service: string): Logger {
  return wrapPino(root.child({ service }));
}
