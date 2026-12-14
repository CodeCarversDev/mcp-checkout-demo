import { describe, expect, it } from 'vitest';

import {
  allInCents,
  formatUsd,
  formatUsdCents,
  optionalUsdToCents,
  rateToBps,
  usdToCents,
} from '../../src/lib/money.js';
import { isLowStock, stockLabel } from '../../src/lib/stock.js';

describe('allInCents', () => {
  it('adds price, shipping and tax on the price (100.00 + 9.00 + 8% = 117.00)', () => {
    expect(allInCents({ priceCents: 10_000, shippingCents: 900, taxRateBps: 800 })).toBe(11_700);
  });

  it('rounds tax to the cent', () => {
    // 109.00 × 7.25% = 7.9025 → 7.90
    expect(allInCents({ priceCents: 10_900, shippingCents: 800, taxRateBps: 725 })).toBe(12_490);
  });

  it('does not tax shipping', () => {
    expect(allInCents({ priceCents: 0, shippingCents: 1_000, taxRateBps: 5_000 })).toBe(1_000);
  });
});

describe('formatUsd', () => {
  it('drops cents for whole dollars', () => {
    expect(formatUsd(12_900)).toBe('$129');
  });

  it('shows cents otherwise', () => {
    expect(formatUsd(12_572)).toBe('$125.72');
    expect(formatUsd(12_570)).toBe('$125.70');
  });

  it('groups thousands', () => {
    expect(formatUsd(123_456)).toBe('$1,234.56');
  });
});

describe('conversions', () => {
  it('avoids float drift', () => {
    expect(usdToCents(150)).toBe(15_000);
    expect(usdToCents(0.29)).toBe(29);
    expect(rateToBps(0.0725)).toBe(725);
  });

  it('keeps an absent amount absent', () => {
    expect(optionalUsdToCents(undefined)).toBeUndefined();
    expect(optionalUsdToCents(0)).toBe(0);
    expect(optionalUsdToCents(150)).toBe(15_000);
  });
});

describe('stockLabel', () => {
  it.each([
    [0, 'Out of stock'],
    [1, 'Only 1 left'],
    [3, 'Only 3 left'],
    [4, 'In stock'],
  ])('stock %i → %s', (stock, label) => {
    expect(stockLabel(stock)).toBe(label);
  });
});

describe('formatUsdCents', () => {
  it('always shows two decimals so itemized figures line up', () => {
    expect(formatUsdCents(10_900)).toBe('$109.00');
    expect(formatUsdCents(800)).toBe('$8.00');
    expect(formatUsdCents(12_572)).toBe('$125.72');
  });
});

describe('isLowStock', () => {
  it('is true from 1 up to the threshold, matching the "Only N left" label', () => {
    expect(isLowStock(0)).toBe(false);
    expect(isLowStock(2)).toBe(true);
    expect(stockLabel(2)).toBe('Only 2 left');
    expect(isLowStock(50)).toBe(false);
  });
});
