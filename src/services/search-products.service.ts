import { Inject, Injectable } from '@nestjs/common';

import { allInCents, formatUsd, optionalUsdToCents, usdToCents } from '../lib/money.js';
import { stockLabel } from '../lib/stock.js';
import type { Product, SearchResult, SearchResultItem } from '../types/index.js';
import type { SearchProductsInput } from '../validators/index.js';
import { CatalogService } from './catalog.service.js';

export interface SearchProductsOutput {
  result: SearchResult;
  text: string;
}

/** Builds both views of one search, from the same items, so text and card never disagree. */
@Injectable()
export class SearchProductsService {
  constructor(@Inject(CatalogService) private readonly catalog: CatalogService) {}

  async run(input: SearchProductsInput, baseUrl: string): Promise<SearchProductsOutput> {
    const products = await this.catalog.search({
      query: input.query,
      maxAllInCents: optionalUsdToCents(input.max_price),
      limit: input.limit,
    });
    const result: SearchResult = {
      query: input.query,
      maxPrice: input.max_price ?? null,
      products: products.map((product) => toResultItem(product, baseUrl)),
    };
    return { result, text: formatTextFallback(result) };
  }
}

export function toResultItem(product: Product, baseUrl: string): SearchResultItem {
  const cents = allInCents(product);
  return {
    id: product.id,
    title: product.title,
    description: product.description,
    imageUrl: product.imageUrl,
    allInCents: cents,
    allIn: formatUsd(cents),
    stock: product.stock,
    stockLabel: stockLabel(product.stock),
    supplierEta: product.supplierEta,
    buyUrl: `${baseUrl}/checkout/${encodeURIComponent(product.id)}`,
  };
}

export function formatTextFallback(result: SearchResult): string {
  const { products, query } = result;
  const budget = result.maxPrice === null ? '' : ` under ${formatUsd(usdToCents(result.maxPrice))}`;
  if (products.length === 0) return `No products matched "${query}"${budget}.`;

  const count = products.length === 1 ? '1 product' : `${products.length} products`;
  const header = `Found ${count} for "${query}"${budget}:`;
  return [header, '', ...products.map(formatProductLine)].join('\n');
}

function formatProductLine(item: SearchResultItem, index: number): string {
  return [
    `${index + 1}. ${item.title}: ${item.allIn} all-in (price + shipping + tax), ${item.stockLabel}`,
    `   Buy: ${item.buyUrl}`,
  ].join('\n');
}
