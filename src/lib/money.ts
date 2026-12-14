import type { Product } from '../types/index.js';

/**
 * The one all-in price every surface shows and the PaymentIntent charges:
 * price + shipping + tax, where tax = price × tax rate rounded to the cent.
 */
export function allInCents(
  product: Pick<Product, 'priceCents' | 'shippingCents' | 'taxRateBps'>
): number {
  return product.priceCents + product.shippingCents + taxCents(product);
}

export function taxCents(product: Pick<Product, 'priceCents' | 'taxRateBps'>): number {
  return Math.round((product.priceCents * product.taxRateBps) / 10_000);
}

/** "$129" when the cents are zero, else "$125.72". */
export function formatUsd(cents: number): string {
  const whole = cents % 100 === 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100);
}

/** Always two decimals ("$109.00"), so the figures of an itemized table line up. */
export function formatUsdCents(cents: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

/** USD amount (as a person, a model or a supplier file writes it) to integer cents. */
export function usdToCents(usd: number): number {
  return Math.round(usd * 100);
}

/** Like `usdToCents`, but an absent amount stays absent (no budget means no limit). */
export function optionalUsdToCents(usd: number | undefined): number | undefined {
  return usd === undefined ? undefined : usdToCents(usd);
}

/** Tax rate as a fraction (0.08) to basis points (800). */
export function rateToBps(rate: number): number {
  return Math.round(rate * 10_000);
}
