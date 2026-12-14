import { Controller, Get, Header, Inject, Req } from '@nestjs/common';
import type { Request } from 'express';

import { SERVER_ENV, type ServerEnv } from '../config/env.js';
import { publicBaseUrl } from '../lib/http/base-url.js';
import { llmsTxt } from '../views/llms.view.js';
import { homeView } from '../views/message.view.js';

@Controller()
export class HomeController {
  constructor(@Inject(SERVER_ENV) private readonly env: ServerEnv) {}

  @Get()
  @Header('Content-Type', 'text/html; charset=utf-8')
  show(@Req() req: Request): string {
    return homeView(`${publicBaseUrl(req, this.env.PUBLIC_BASE_URL)}/mcp`);
  }

  @Get('robots.txt')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  robots(): string {
    return 'User-agent: *\nDisallow: /checkout/\nDisallow: /order/\n';
  }

  /** How an AI agent can use this demo (llmstxt.org). */
  @Get('llms.txt')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  llms(@Req() req: Request): string {
    return llmsTxt(publicBaseUrl(req, this.env.PUBLIC_BASE_URL));
  }

  @Get('healthz')
  health(): { ok: true } {
    return { ok: true };
  }
}
