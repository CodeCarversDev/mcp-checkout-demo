import { z } from 'zod';

export const productIdSchema = z.string().regex(/^[a-z0-9-]{1,64}$/);

export const orderIdSchema = z.string().regex(/^[a-z0-9]{20,40}$/);
