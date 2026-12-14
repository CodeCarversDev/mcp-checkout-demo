import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from '@modelcontextprotocol/ext-apps/server';
import {
  McpServer,
  type CallToolResult,
  type ReadResourceResult,
} from '@modelcontextprotocol/server';
import { Inject, Injectable } from '@nestjs/common';

import {
  CARD_IMAGE_DOMAINS,
  CARD_URI,
  MCP_SERVER_NAME,
  MCP_SERVER_VERSION,
  SEARCH_PRODUCTS_DESCRIPTION,
} from '../config/constants.js';
import { readCardHtml } from '../lib/assets.js';
import { createLogger } from '../lib/logging/logger.js';
import { searchProductsInputSchema, searchResultSchema } from '../validators/index.js';
import { SearchProductsService } from './search-products.service.js';

const log = createLogger('mcp');

/**
 * Builds one MCP server per request. The transport is stateless, so every
 * request may land on a different serverless instance.
 */
@Injectable()
export class McpServerService {
  constructor(
    @Inject(SearchProductsService) private readonly searchProducts: SearchProductsService
  ) {}

  create(baseUrl: string): McpServer {
    const server = new McpServer({ name: MCP_SERVER_NAME, version: MCP_SERVER_VERSION });
    const uiMeta = { ui: { resourceUri: CARD_URI } };

    registerAppTool(
      server,
      'search_products',
      {
        title: 'Search products',
        description: SEARCH_PRODUCTS_DESCRIPTION,
        inputSchema: searchProductsInputSchema,
        outputSchema: searchResultSchema,
        annotations: {
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false,
        },
        _meta: { ...uiMeta, 'openai/outputTemplate': CARD_URI },
      },
      async (input): Promise<CallToolResult> => {
        const { result, text } = await this.searchProducts.run(input, baseUrl);
        log.info('search_products', {
          results: result.products.length,
          hasBudget: result.maxPrice !== null,
        });
        return {
          content: [{ type: 'text', text }],
          structuredContent: result,
          _meta: uiMeta,
        };
      }
    );

    registerAppResource(
      server,
      'Product search results',
      CARD_URI,
      { mimeType: RESOURCE_MIME_TYPE, description: 'Card that shows search_products results.' },
      async (): Promise<ReadResourceResult> => ({
        contents: [
          {
            uri: CARD_URI,
            mimeType: RESOURCE_MIME_TYPE,
            text: await readCardHtml(),
            _meta: {
              ui: { csp: { resourceDomains: CARD_IMAGE_DOMAINS }, prefersBorder: true },
              'openai/widgetCSP': { resource_domains: CARD_IMAGE_DOMAINS, connect_domains: [] },
              'openai/widgetPrefersBorder': true,
            },
          },
        ],
      })
    );

    return server;
  }
}
