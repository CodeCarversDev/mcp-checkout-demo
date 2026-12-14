import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import type { Request } from 'express';

import { SERVER_ENV, type ServerEnv } from '../config/env.js';
import { ForbiddenError } from '../lib/errors.js';
import { publicBaseUrl } from '../lib/http/base-url.js';

/**
 * Blocks cross-site form posts (CSRF) to state-changing routes. Browsers send
 * `Sec-Fetch-Site` and `Origin` on POST; a request from another site is
 * refused. Clients that send neither (curl, tests) pass.
 */
@Injectable()
export class SameOriginGuard implements CanActivate {
  constructor(@Inject(SERVER_ENV) private readonly env: ServerEnv) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const ownOrigin = publicBaseUrl(req, this.env.PUBLIC_BASE_URL);
    if (isCrossSite(req) || hasForeignOrigin(req, ownOrigin)) {
      throw new ForbiddenError('This action must come from the order page.', 'cross_site_request');
    }
    return true;
  }
}

const ALLOWED_FETCH_SITES = new Set(['same-origin', 'none']);

/** A missing header (old browser, curl) is not proof of cross-site. */
function isCrossSite(req: Request): boolean {
  const site = req.get('sec-fetch-site');
  return site !== undefined && !ALLOWED_FETCH_SITES.has(site);
}

function hasForeignOrigin(req: Request, ownOrigin: string): boolean {
  const origin = req.get('origin');
  return origin !== undefined && origin !== ownOrigin;
}
