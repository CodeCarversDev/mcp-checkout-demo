/**
 * Loads `prisma/catalog.json` (USD amounts, as a supplier would send them) into
 * `products`. Idempotent: re-running updates prices and stock in place.
 *
 *   pnpm db:seed
 */
import { readFile } from 'node:fs/promises';

import { PrismaPg } from '@prisma/adapter-pg';

import { rateToBps, usdToCents } from '../src/lib/money.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { catalogFileSchema } from '../src/validators/index.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set.');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

try {
  const rows = catalogFileSchema.parse(
    JSON.parse(await readFile(new URL('./catalog.json', import.meta.url), 'utf8'))
  );
  for (const [position, row] of rows.entries()) {
    const data = {
      position,
      title: row.title,
      description: row.description,
      imageUrl: row.image_url,
      priceCents: usdToCents(row.price),
      shippingCents: usdToCents(row.shipping),
      taxRateBps: rateToBps(row.tax_rate),
      stock: row.stock,
      supplierEta: row.supplier_eta,
    };
    await prisma.product.upsert({
      where: { id: row.id },
      create: { id: row.id, ...data },
      update: data,
    });
  }
  console.log(`Seeded ${rows.length} products.`);
} finally {
  await prisma.$disconnect();
}
