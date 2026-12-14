import { CARD_URI, SEARCH_LIMIT_DEFAULT, SEARCH_LIMIT_MAX } from '../config/constants.js';

const REPO = 'https://github.com/CodeCarversDev/mcp-checkout-demo';

/**
 * `/llms.txt` (llmstxt.org): how an AI agent can use this demo, in plain
 * Markdown. The repository's `llms.txt` is this text for the live demo; a unit
 * test keeps the two equal.
 */
export function llmsTxt(baseUrl: string): string {
  return `# MCP checkout demo

> A demo store that AI assistants can search through MCP, with a Stripe checkout that authorizes the payment first and captures it only after the supplier confirms. Stripe runs in test mode: no real money moves.

The catalog is a sample of outdoor and travel products. Searching is read-only; only a person on the checkout page can pay.

## Use it

- MCP endpoint: ${baseUrl}/mcp (Streamable HTTP, stateless, no authentication).
- Tool \`search_products\`: \`query\` (string, required), \`max_price\` (all-in USD cap, optional), \`limit\` (1 to ${SEARCH_LIMIT_MAX}, default ${SEARCH_LIMIT_DEFAULT}). It returns a numbered text list with a Buy link per product, the same data as \`structuredContent\`, and an MCP Apps card at \`${CARD_URI}\`.
- All-in price = price + shipping + tax. Out-of-stock products are never returned.
- Buy links open ${baseUrl}/checkout/<product-id>. The server re-checks price and stock there, then the person pays with a Stripe test card: 4242 4242 4242 4242, any future date, any CVC.
- After paying, ${baseUrl}/order/<order-id> shows "Authorized, not charged yet". The person confirms or declines as the supplier; the order ends "Captured" or "Canceled, hold released".

## Docs

- [README](${REPO}#readme): what the demo is and how to try it.
- [Architecture](${REPO}/blob/main/docs/architecture.md): the flow, the tool contract, the card and the order states.
- [Connecting Claude and ChatGPT](${REPO}/blob/main/NOTES.md): tested steps for each client.
- [server.json](${REPO}/blob/main/server.json): the MCP Registry manifest.

## Optional

- [Local setup](${REPO}/blob/main/docs/setup.md): run it on your machine.
- [Deploy](${REPO}/blob/main/docs/deploy.md): run your own copy.
- [Security policy](${REPO}/blob/main/SECURITY.md)
`;
}
