import { randomUUID } from 'node:crypto';

import type { LoggerService } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

import { runWithLogContext } from './log-context.js';
import { createLogger, type Logger } from './logger.js';

const httpLog = createLogger('http');

/**
 * Express middleware: binds a `requestId` (Vercel's id when present) for every
 * log line of the request and logs one line when the response finishes. Logs
 * the path only, never the query string or body.
 */
export function requestLogging(req: Request, res: Response, next: NextFunction): void {
  const requestId = req.get('x-vercel-id') ?? randomUUID();
  const started = performance.now();
  res.on('finish', () => {
    httpLog.info('request finished', {
      requestId,
      method: req.method,
      path: req.path,
      status: res.statusCode,
      durationMs: Math.round(performance.now() - started),
    });
  });
  runWithLogContext({ requestId }, next);
}

/** Routes Nest's own framework logs through pino. */
export class NestPinoLogger implements LoggerService {
  private readonly logger: Logger = createLogger('nest');

  log(message: unknown, context?: unknown): void {
    this.logger.info(String(message), contextField(context));
  }
  error(message: unknown, trace?: unknown, context?: unknown): void {
    this.logger.error(String(message), {
      ...(typeof trace === 'string' ? { trace } : {}),
      ...contextField(context),
    });
  }
  warn(message: unknown, context?: unknown): void {
    this.logger.warn(String(message), contextField(context));
  }
  debug(message: unknown, context?: unknown): void {
    this.logger.debug(String(message), contextField(context));
  }
  verbose(message: unknown, context?: unknown): void {
    this.logger.trace(String(message), contextField(context));
  }
}

function contextField(context: unknown): Record<string, unknown> {
  return typeof context === 'string' ? { context } : {};
}
