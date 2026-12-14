import { AsyncLocalStorage } from 'node:async_hooks';

/** Correlation fields carried through one request (e.g. `requestId`). */
export type LogContext = Record<string, unknown>;

const storage = new AsyncLocalStorage<LogContext>();

/** Run `fn` with `fields` bound; nested calls merge over the parent context. */
export function runWithLogContext<T>(fields: LogContext, fn: () => T): T {
  return storage.run({ ...storage.getStore(), ...fields }, fn);
}

/**
 * The active context, or `{}` outside one. Returns a copy: pino merges a log
 * call's own fields into the object its mixin returns, so handing out the
 * stored object would leak one line's fields into every later line.
 */
export function getLogContext(): LogContext {
  const current = storage.getStore();
  return current ? { ...current } : {};
}
