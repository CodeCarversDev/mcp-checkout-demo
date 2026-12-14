import { describe, expect, it } from 'vitest';

import { CatalogService } from '../../src/services/catalog.service.js';
import { fakeCatalogRepository, product } from '../support/fakes.js';

const products = [
  product({
    id: 'shell',
    title: 'Waterproof trail shell jacket',
    priceCents: 10_900,
    shippingCents: 800,
    stock: 2,
  }),
  product({
    id: 'rain',
    title: 'Packable waterproof rain jacket',
    priceCents: 7_900,
    shippingCents: 600,
    stock: 12,
  }),
  product({
    id: 'parka',
    title: 'Waterproof insulated parka',
    description: 'Warm winter jacket.',
    priceCents: 18_900,
    shippingCents: 1_000,
    stock: 5,
  }),
  product({
    id: 'wind',
    title: 'Ultralight wind jacket',
    description: 'Waterproof-ish.',
    priceCents: 5_900,
    stock: 0,
  }),
  product({ id: 'boots', title: 'Waterproof hiking boots', priceCents: 13_900, stock: 7 }),
];

const service = new CatalogService(fakeCatalogRepository(products));

describe('CatalogService.search', () => {
  it('matches every query word and keeps catalog order', async () => {
    const found = await service.search({ query: 'waterproof jacket', limit: 5 });
    expect(found.map((p) => p.id)).toEqual(['shell', 'rain', 'parka']);
  });

  it('filters by all-in price, inclusive', async () => {
    // shell 125.72, rain 91.32, parka 214.12
    const found = await service.search({
      query: 'waterproof jacket',
      maxAllInCents: 15_000,
      limit: 5,
    });
    expect(found.map((p) => p.id)).toEqual(['shell', 'rain']);
    const exact = await service.search({
      query: 'waterproof jacket',
      maxAllInCents: 12_572,
      limit: 5,
    });
    expect(exact.map((p) => p.id)).toEqual(['shell', 'rain']);
  });

  it('never returns out-of-stock products', async () => {
    const found = await service.search({ query: 'wind jacket', limit: 5 });
    expect(found).toEqual([]);
  });

  it('applies the limit', async () => {
    const found = await service.search({ query: 'waterproof', limit: 3 });
    expect(found).toHaveLength(3);
  });

  it('returns nothing when no product matches', async () => {
    expect(await service.search({ query: 'kayak', limit: 3 })).toEqual([]);
  });
});
