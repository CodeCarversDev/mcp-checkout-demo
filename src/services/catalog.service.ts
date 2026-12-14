import { Inject, Injectable } from '@nestjs/common';
import { allInCents } from '../lib/money.js';
import { isInStock } from '../lib/stock.js';
import { containsAllWords } from '../lib/text.js';
import { CatalogRepository } from '../repositories/catalog.repository.js';
import type { Product, SearchCriteria } from '../types/index.js';

@Injectable()
export class CatalogService {
  constructor(@Inject(CatalogRepository) private readonly repository: CatalogRepository) {}

  async search(criteria: SearchCriteria): Promise<Product[]> {
    const products = await this.repository.findAll();
    return products
      .filter(isInStock)
      .filter((product) =>
        containsAllWords(`${product.title} ${product.description}`, criteria.query)
      )
      .filter((product) => allInCents(product) <= (criteria.maxAllInCents ?? Infinity))
      .slice(0, criteria.limit);
  }

  /** Current price and stock for one product, read from the source right now. */
  async findById(id: string): Promise<Product | null> {
    return this.repository.findById(id);
  }
}
