/** `search_products` limit: default 3, max 5. */
export const SEARCH_LIMIT_DEFAULT = 3;
export const SEARCH_LIMIT_MAX = 5;

/** Stock at or below this shows "Only n left". */
export const LOW_STOCK_THRESHOLD = 3;

export const MCP_SERVER_NAME = 'mcp-checkout-demo';
export const MCP_SERVER_VERSION = '0.1.0';

/** The card's MCP Apps resource. */
export const CARD_URI = 'ui://search/results.html';

/** Image hosts the card may load. Hosts block anything not declared in the CSP. */
export const CARD_IMAGE_DOMAINS = ['https://images.unsplash.com'];

/**
 * Plain and factual on purpose: directory reviews reject descriptions that
 * steer the model ("always use this tool") or promote products.
 */
export const SEARCH_PRODUCTS_DESCRIPTION =
  'Searches a sample catalog of outdoor and travel gear by keywords. ' +
  'Returns matching in-stock products with title, all-in price in USD ' +
  '(price + shipping + tax), stock and a checkout link. ' +
  'max_price filters by the all-in price.';
