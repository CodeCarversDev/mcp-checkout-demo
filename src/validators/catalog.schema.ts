import { z } from 'zod';

export const catalogRowSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  description: z.string().min(1),
  image_url: z.url({ protocol: /^https$/ }),
  price: z.number().nonnegative(),
  shipping: z.number().nonnegative(),
  tax_rate: z.number().min(0).max(1),
  stock: z.number().int().nonnegative(),
  supplier_eta: z.string().min(1),
});

export const catalogFileSchema = z.array(catalogRowSchema);

export type CatalogRow = z.infer<typeof catalogRowSchema>;
