import { NodeStreamableHTTPServerTransport } from '@modelcontextprotocol/node';
import { All, Controller, Inject, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';

import { SERVER_ENV, type ServerEnv } from '../config/env.js';
import { publicBaseUrl } from '../lib/http/base-url.js';
import { McpServerService } from '../services/mcp-server.service.js';

@Controller()
export class McpController {
  constructor(
    @Inject(McpServerService) private readonly mcp: McpServerService,
    @Inject(SERVER_ENV) private readonly env: ServerEnv
  ) {}

  @All('mcp')
  async handle(@Req() req: Request, @Res() res: Response): Promise<void> {
    const server = this.mcp.create(publicBaseUrl(req, this.env.PUBLIC_BASE_URL));
    const transport = new NodeStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    res.on('close', () => {
      void transport.close().catch(() => undefined);
      void server.close().catch(() => undefined);
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  }
}
