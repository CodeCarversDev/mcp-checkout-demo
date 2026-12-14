import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../lib/prisma.js';
import type { Product } from '../types/index.js';

@Injectable()
export class CatalogRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  findAll(): Promise<Product[]> {
    return this.prisma.product.findMany({
      select: {
        id: true,
        title: true,
        description: true,
        imageUrl: true,
        priceCents: true,
        shippingCents: true,
        taxRateBps: true,
        stock: true,
        supplierEta: true,
      },
      orderBy: { position: 'asc' },
    });
  }

  findById(id: string): Promise<Product | null> {
    return this.prisma.product.findUnique({
      select: {
        id: true,
        title: true,
        description: true,
        imageUrl: true,
        priceCents: true,
        shippingCents: true,
        taxRateBps: true,
        stock: true,
        supplierEta: true,
      },
      where: { id },
    });
  }
}
