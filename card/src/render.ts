/** Pure DOM rendering of the card, kept apart from the host bridge so it is easy to test. */

export interface CardItem {
  id: string;
  title: string;
  imageUrl: string;
  allIn: string;
  stockLabel: string;
  buyUrl: string;
}

export interface CardData {
  query: string;
  products: CardItem[];
}

export const MAX_TILES = 3;

export type OnBuy = (item: CardItem, button: HTMLButtonElement) => void;

/** Renders up to three tiles. Uses DOM APIs only, never innerHTML, so catalog text cannot inject markup. */
export function renderCard(root: HTMLElement, data: CardData, onBuy: OnBuy): void {
  root.replaceChildren();
  if (data.products.length === 0) {
    root.append(el('p', 'empty', `No products matched "${data.query}".`));
    return;
  }
  for (const item of data.products.slice(0, MAX_TILES)) {
    root.append(tile(item, onBuy));
  }
}

function tile(item: CardItem, onBuy: OnBuy): HTMLElement {
  const article = el('article', 'tile');
  const img = document.createElement('img');
  img.src = item.imageUrl;
  img.alt = '';
  img.loading = 'lazy';
  img.addEventListener('error', () => img.remove());

  const body = el('div', 'tile-body');
  body.append(el('h3', 'title', item.title));
  const price = el('p', 'price', item.allIn);
  price.append(el('span', 'per', ' all-in'));
  body.append(price);
  const lowStock = item.stockLabel.startsWith('Only');
  body.append(el('p', lowStock ? 'stock low' : 'stock', item.stockLabel));

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'buy';
  button.textContent = 'Buy';
  button.setAttribute('aria-label', `Buy ${item.title}`);
  button.addEventListener('click', () => onBuy(item, button));
  body.append(button);

  article.append(img, body);
  return article;
}

/** Shows the checkout URL as a plain link when the host refuses to open it. */
export function showFallbackLink(button: HTMLButtonElement, url: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.className = 'fallback';
  link.textContent = 'Open checkout';
  button.replaceWith(link);
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
