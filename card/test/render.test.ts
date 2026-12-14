// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { type CardItem, renderCard, showFallbackLink } from '../src/render.js';

const item = (id: string, overrides: Partial<CardItem> = {}): CardItem => ({
  id,
  title: `Product ${id}`,
  imageUrl: `https://images.unsplash.com/${id}`,
  allIn: '$125.72',
  stockLabel: 'In stock',
  buyUrl: `https://demo.test/checkout/${id}`,
  ...overrides,
});

describe('renderCard', () => {
  it('renders at most three tiles with price and stock', () => {
    const root = document.createElement('main');
    renderCard(
      root,
      { query: 'jacket', products: ['a', 'b', 'c', 'd'].map((id) => item(id)) },
      () => {}
    );
    const tiles = root.querySelectorAll('article.tile');
    expect(tiles).toHaveLength(3);
    expect(tiles[0]?.querySelector('.price')?.textContent).toBe('$125.72 all-in');
  });

  it('marks low stock', () => {
    const root = document.createElement('main');
    renderCard(
      root,
      { query: 'q', products: [item('a', { stockLabel: 'Only 2 left' })] },
      () => {}
    );
    expect(root.querySelector('.stock')?.classList.contains('low')).toBe(true);
  });

  it('inserts catalog text as text, never as markup', () => {
    const root = document.createElement('main');
    renderCard(
      root,
      { query: 'q', products: [item('a', { title: '<img src=x onerror=alert(1)>' })] },
      () => {}
    );
    expect(root.querySelector('.title')?.textContent).toBe('<img src=x onerror=alert(1)>');
    expect(root.querySelectorAll('img')).toHaveLength(1);
  });

  it('says so when nothing matched', () => {
    const root = document.createElement('main');
    renderCard(root, { query: 'tent', products: [] }, () => {});
    expect(root.textContent).toContain('No products matched "tent".');
  });

  it('passes the clicked item to Buy, and can fall back to a link', () => {
    const root = document.createElement('main');
    const onBuy = vi.fn();
    renderCard(root, { query: 'q', products: [item('a')] }, onBuy);
    const button = root.querySelector<HTMLButtonElement>('button.buy')!;
    button.click();
    expect(onBuy).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }), button);

    showFallbackLink(button, 'https://demo.test/checkout/a');
    const link = root.querySelector<HTMLAnchorElement>('a.fallback')!;
    expect(link.href).toBe('https://demo.test/checkout/a');
    expect(link.rel).toBe('noopener noreferrer');
  });
});
