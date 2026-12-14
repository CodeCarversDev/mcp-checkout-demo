import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { allInCents, rateToBps, usdToCents } from '../../src/lib/money.js';
import { containsAllWords } from '../../src/lib/text.js';
import { catalogFileSchema } from '../../src/validators/index.js';

const rows = catalogFileSchema.parse(
  JSON.parse(readFileSync(new URL('../../prisma/catalog.json', import.meta.url), 'utf8'))
);
const allIn = (row: (typeof rows)[number]) =>
  allInCents({
    priceCents: usdToCents(row.price),
    shippingCents: usdToCents(row.shipping),
    taxRateBps: rateToBps(row.tax_rate),
  });

describe('prisma/catalog.json', () => {
  it('has unique ids and Unsplash images', () => {
    expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
    for (const row of rows) expect(row.image_url).toMatch(/^https:\/\/images\.unsplash\.com\//);
  });

  it('has at least two waterproof jackets in stock under $150 all-in', () => {
    const jackets = rows.filter(
      (r) =>
        r.stock > 0 &&
        allIn(r) <= 15_000 &&
        containsAllWords(`${r.title} ${r.description}`, 'waterproof jacket')
    );
    expect(jackets.length).toBeGreaterThanOrEqual(2);
  });

  it('has one product out of stock and one with stock 2', () => {
    expect(rows.some((r) => r.stock === 0)).toBe(true);
    expect(rows.some((r) => r.stock === 2)).toBe(true);
  });
});
