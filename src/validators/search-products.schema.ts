import { z } from 'zod';
import { SEARCH_LIMIT_DEFAULT, SEARCH_LIMIT_MAX } from '../config/constants.js';
import type { SearchResult, SearchResultItem } from '../types/index.js';

export const searchProductsInputSchema = z.object({
  query: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .describe(
      'Keywords to match against product titles and descriptions, e.g. "waterproof jacket".'
    ),
  max_price: z
    .number()
    .positive()
    .max(1_000_000)
    .optional()
    .describe('Maximum all-in price in USD (price + shipping + tax). Optional.'),
  limit: z
    .number()
    .int()
    .min(1)
    .max(SEARCH_LIMIT_MAX)
    .default(SEARCH_LIMIT_DEFAULT)
    .describe(
      `Maximum number of products to return, 1 to ${SEARCH_LIMIT_MAX}. Default ${SEARCH_LIMIT_DEFAULT}.`
    ),
});

export type SearchProductsInput = z.infer<typeof searchProductsInputSchema>;

export const searchResultItemSchema: z.ZodType<SearchResultItem> = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  imageUrl: z.string(),
  allInCents: z.number().int(),
  allIn: z.string(),
  stock: z.number().int(),
  stockLabel: z.string(),
  supplierEta: z.string(),
  buyUrl: z.string(),
});

export const searchResultSchema: z.ZodType<SearchResult> = z.object({
  query: z.string(),
  maxPrice: z.number().nullable(),
  products: z.array(searchResultItemSchema),
});
