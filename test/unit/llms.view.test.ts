import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { llmsTxt } from '../../src/views/llms.view.js';

const LIVE_DEMO = 'https://mcp-checkout.demo.codecarvers.dev';

describe('llmsTxt', () => {
  it('follows the llms.txt shape: title, then a summary quote', () => {
    expect(llmsTxt(LIVE_DEMO)).toMatch(/^# MCP checkout demo\n\n> \S/);
  });

  it('points agents at the MCP endpoint and checkout of the given host', () => {
    const text = llmsTxt('https://shop.example');
    expect(text).toContain('MCP endpoint: https://shop.example/mcp');
    expect(text).toContain('https://shop.example/checkout/<product-id>');
    expect(text).not.toContain(LIVE_DEMO);
  });

  it('matches the llms.txt file in the repository, written for the live demo', () => {
    const file = readFileSync(new URL('../../llms.txt', import.meta.url), 'utf8');
    expect(file).toBe(llmsTxt(LIVE_DEMO));
  });
});
