import {
  App,
  applyDocumentTheme,
  applyHostFonts,
  applyHostStyleVariables,
  type McpUiHostContext,
} from '@modelcontextprotocol/ext-apps';

import { renderCard, showFallbackLink, type CardData, type CardItem } from './render.js';
import './styles.css';

const root = document.querySelector<HTMLElement>('.results');
if (!root) throw new Error('Card root element missing.');

function applyHostContext(ctx: McpUiHostContext): void {
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  if (ctx.styles?.css?.fonts) applyHostFonts(ctx.styles.css.fonts);
}

function isCardData(value: unknown): value is CardData {
  return (
    typeof value === 'object' &&
    value !== null &&
    Array.isArray((value as { products?: unknown }).products)
  );
}

async function buy(item: CardItem, button: HTMLButtonElement): Promise<void> {
  button.disabled = true;
  try {
    // MCP Apps open-link request; the host may ask the person to confirm.
    const { isError } = await app.openLink({ url: item.buyUrl });
    if (isError) showFallbackLink(button, item.buyUrl);
  } catch {
    showFallbackLink(button, item.buyUrl);
  } finally {
    button.disabled = false;
  }
}

const app = new App({ name: 'Product search results', version: '0.1.0' });

// Register every handler before connect().
app.ontoolresult = (result) => {
  const data = result.structuredContent;
  if (isCardData(data)) {
    renderCard(root, data, (item, button) => void buy(item, button));
  } else {
    root.replaceChildren(
      Object.assign(document.createElement('p'), {
        className: 'empty',
        textContent: 'No results to show.',
      })
    );
  }
};
app.onhostcontextchanged = applyHostContext;
app.onteardown = async () => ({});
// oxlint-disable-next-line unicorn/prefer-add-event-listener -- ext-apps App handler, not a DOM event
app.onerror = (error) => console.error(error);

await app.connect();
const context = app.getHostContext();
if (context) applyHostContext(context);
