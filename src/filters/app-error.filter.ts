import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException } from '@nestjs/common';
import type { Request, Response } from 'express';

import { outOfStockView } from '../views/checkout.view.js';
import { messageView } from '../views/message.view.js';
import { AppError, NotFoundError, OutOfStockError, ProviderError } from '../lib/errors.js';
import { createLogger } from '../lib/logging/logger.js';

const log = createLogger('http-errors');

/**
 * The one place errors become responses. Services and providers throw
 * `AppError`s by name and never set a status; this filter reads it.
 * `/mcp` answers in JSON-RPC, every other route renders an HTML page.
 * Internal details (causes, stack traces) stay in the logs.
 */
@Catch()
export class AppErrorFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();
    const status = statusOf(error);

    if (status >= 500) {
      log.error('request failed', {
        path: req.path,
        status,
        code: error instanceof AppError ? error.code : 'internal_error',
        ...(error instanceof ProviderError ? { provider: error.provider } : {}),
        error: describe(error instanceof ProviderError ? error.cause : error),
      });
    }
    if (res.headersSent) return;

    if (req.path.startsWith('/mcp')) {
      res.status(status).json({
        jsonrpc: '2.0',
        error: {
          code: -32603,
          message: status >= 500 ? 'Internal server error' : messageOf(error),
        },
        id: null,
      });
      return;
    }

    res.status(status).type('html').send(pageFor(error, status));
  }
}

function statusOf(error: unknown): number {
  if (error instanceof AppError) return error.statusCode;
  if (error instanceof HttpException) return error.getStatus();
  return 500;
}

function messageOf(error: unknown): string {
  return error instanceof AppError || error instanceof HttpException ? error.message : 'Error';
}

function pageFor(error: unknown, status: number): string {
  if (error instanceof OutOfStockError) return outOfStockView(error.productTitle);
  if (error instanceof NotFoundError || status === 404) {
    return messageView('Not found', 'This page does not exist, or the link has expired.');
  }
  if (error instanceof ProviderError) {
    return messageView(
      'Payment service unavailable',
      'Stripe did not respond as expected. Try again in a moment.'
    );
  }
  if (status < 500) return messageView('Request not valid', messageOf(error));
  return messageView('Something went wrong', 'The request failed. Try again in a moment.');
}

function describe(error: unknown): Record<string, unknown> {
  if (error instanceof Error) {
    return { name: error.name, message: error.message, stack: error.stack };
  }
  return { value: String(error) };
}
