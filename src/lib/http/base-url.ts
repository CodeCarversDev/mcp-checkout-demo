import type { Request } from 'express';

/**
 * Public origin for absolute links (Buy URLs). The configured URL wins;
 * otherwise the request's own scheme and host (Express trusts the proxy's
 * X-Forwarded-* headers, so this is https on Vercel).
 */
export function publicBaseUrl(req: Request, configured: string | undefined): string {
  if (configured) return configured;
  return `${req.protocol}://${req.get('host') ?? 'localhost'}`;
}
