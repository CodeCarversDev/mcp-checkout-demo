import type { CorsOptionsDelegate } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { requestLogging } from './lib/logging/request-logging.js';

/** Shared HTTP setup, also applied to test apps built with `Test.createTestingModule`. */
export function configureApp(app: NestExpressApplication): void {
  // One proxy hop (Vercel's edge) terminates TLS: trust its X-Forwarded-Proto
  // for https Buy links, and nothing a client adds before it.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(requestLogging);
  app.use(sameOriginReferrer);
  app.enableCors(corsForMcpOnly);
}

/**
 * Stripe returns to /order/:id with the payment's client secret in the query
 * string: never send it to another site in Referer.
 */
function sameOriginReferrer(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
}

/** Browser MCP clients (Inspector) call `/mcp` cross-origin; every other route stays same-origin. */
const corsForMcpOnly: CorsOptionsDelegate<Request> = (req, callback) => {
  const path = req.url.split('?')[0];
  callback(null, {
    origin: path === '/mcp' ? '*' : false,
    exposedHeaders: ['mcp-session-id', 'mcp-protocol-version'],
  });
};
