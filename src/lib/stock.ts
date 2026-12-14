import { LOW_STOCK_THRESHOLD } from '../config/constants.js';
import type { Product } from '../types/index.js';

export function isInStock(product: Pick<Product, 'stock'>): boolean {
  return product.stock > 0;
}

/** In stock but at or under the threshold where the label turns to "Only N left". */
export function isLowStock(stock: number): boolean {
  return stock > 0 && stock <= LOW_STOCK_THRESHOLD;
}

export function stockLabel(stock: number): string {
  if (stock <= 0) return 'Out of stock';
  if (isLowStock(stock)) return `Only ${stock} left`;
  return 'In stock';
}
