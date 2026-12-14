import type { ArgumentsHost } from '@nestjs/common';
import { describe, expect, it } from 'vitest';

import { AppErrorFilter } from '../../src/filters/app-error.filter.js';
import { NotFoundError, OutOfStockError, ProviderError } from '../../src/lib/errors.js';

function run(error: unknown, path: string) {
  const sent: { status?: number; json?: unknown; html?: string } = {};
  const res = {
    headersSent: false,
    status(code: number) {
      sent.status = code;
      return this;
    },
    json(body: unknown) {
      sent.json = body;
    },
    type() {
      return this;
    },
    send(body: string) {
      sent.html = body;
    },
  };
  const host = {
    switchToHttp: () => ({ getRequest: () => ({ path }), getResponse: () => res }),
  } as unknown as ArgumentsHost;
  new AppErrorFilter().catch(error, host);
  return sent;
}

describe('AppErrorFilter', () => {
  it('answers /mcp in JSON-RPC and hides internal details', () => {
    const sent = run(
      new ProviderError('Stripe could not x', 'stripe', new Error('secret detail')),
      '/mcp'
    );
    expect(sent.status).toBe(502);
    expect(sent.json).toEqual({
      jsonrpc: '2.0',
      error: { code: -32603, message: 'Internal server error' },
      id: null,
    });
  });

  it('renders the out-of-stock page with 409', () => {
    const sent = run(new OutOfStockError('wind', 'Ultralight wind jacket'), '/checkout/wind');
    expect(sent.status).toBe(409);
    expect(sent.html).toContain('Ultralight wind jacket');
  });

  it('renders not found with 404', () => {
    const sent = run(new NotFoundError('Order not found.'), '/order/x');
    expect(sent.status).toBe(404);
    expect(sent.html).toContain('Not found');
  });

  it('renders unknown errors as 500 without the message', () => {
    const sent = run(new Error('db password in message'), '/checkout/x');
    expect(sent.status).toBe(500);
    expect(sent.html).not.toContain('password');
  });
});
