import { describe, expect, it } from 'vitest';

import { CatalogService } from '../../src/services/catalog.service.js';
import { SearchProductsService } from '../../src/services/search-products.service.js';
import { searchProductsInputSchema } from '../../src/validators/index.js';
import { fakeCatalogRepository, product } from '../support/fakes.js';

const service = new SearchProductsService(
  new CatalogService(
    fakeCatalogRepository([
      product({ id: 'shell', title: 'Waterproof trail shell jacket', stock: 2 }),
      product({
        id: 'rain',
        title: 'Packable waterproof rain jacket',
        priceCents: 7_900,
        shippingCents: 600,
        stock: 12,
      }),
    ])
  )
);

const run = (input: unknown) =>
  service.run(searchProductsInputSchema.parse(input), 'https://demo.test');

describe('SearchProductsService', () => {
  it('builds a numbered text list with price, stock and Buy URL', async () => {
    const { text } = await run({ query: 'waterproof jacket', max_price: 150 });
    expect(text).toBe(
      [
        'Found 2 products for "waterproof jacket" under $150:',
        '',
        '1. Waterproof trail shell jacket: $125.72 all-in (price + shipping + tax), Only 2 left',
        '   Buy: https://demo.test/checkout/shell',
        '2. Packable waterproof rain jacket: $91.32 all-in (price + shipping + tax), In stock',
        '   Buy: https://demo.test/checkout/rain',
      ].join('\n')
    );
  });

  it('gives the card the same products, prices, stock and links as the text', async () => {
    const { result, text } = await run({ query: 'waterproof jacket' });
    for (const item of result.products) {
      expect(text).toContain(`${item.title}: ${item.allIn} all-in`);
      expect(text).toContain(item.stockLabel);
      expect(text).toContain(`Buy: ${item.buyUrl}`);
    }
    expect(result.products.map((p) => p.id)).toEqual(['shell', 'rain']);
  });

  it('says so when nothing matched', async () => {
    const { result, text } = await run({ query: 'kayak', max_price: 20 });
    expect(result.products).toEqual([]);
    expect(text).toBe('No products matched "kayak" under $20.');
  });
});

describe('searchProductsInputSchema', () => {
  it('defaults limit to 3', () => {
    expect(searchProductsInputSchema.parse({ query: 'tent' }).limit).toBe(3);
  });

  it.each([0, 6, 2.5])('rejects limit %s', (limit) => {
    expect(searchProductsInputSchema.safeParse({ query: 'tent', limit }).success).toBe(false);
  });

  it('rejects an empty query and a negative budget', () => {
    expect(searchProductsInputSchema.safeParse({ query: '  ' }).success).toBe(false);
    expect(searchProductsInputSchema.safeParse({ query: 'tent', max_price: -1 }).success).toBe(
      false
    );
  });
});
