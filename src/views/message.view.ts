import { escapeHtml } from '../lib/text.js';
import { layoutView } from './layout.view.js';

/** Plain message page for errors and not-found. */
export function messageView(title: string, message: string): string {
  return layoutView({
    title,
    body: `<section class="card"><h1>${escapeHtml(title)}</h1><p class="muted">${escapeHtml(message)}</p></section>`,
  });
}

export function homeView(mcpUrl: string): string {
  return layoutView({
    title: 'Product search and checkout',
    body: `
<section class="card home">
  <h1>Product search and checkout inside AI assistants</h1>
  <p class="muted">A remote MCP server with one read-only tool, <code>search_products</code>, over a sample catalog of outdoor and travel gear.
  Results show as a card where the client supports MCP Apps, and as a plain-text list everywhere else.
  Checkout authorizes the card first and captures after the supplier confirms. Stripe test mode only.</p>
  <h2>Connector URL</h2>
  <p class="connector"><code>${escapeHtml(mcpUrl)}</code></p>
  <p class="muted small">Add it as a custom connector in Claude, or as an app in ChatGPT developer mode, then ask for a product within a budget.</p>
</section>`,
  });
}
