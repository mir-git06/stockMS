import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

export const createOrderSchema = z.object({
  customerName: z.string().trim().max(100).optional(),
  customerPhone: z.string().trim().max(20).optional(),
  items: z
    .array(
      z.object({
        productId: objectId,
        variantId: objectId,
        quantity: z.number().int().min(1).max(10000),
      })
    )
    .min(1, 'At least one item is required')
    .max(50)
    .refine(
      (items) => new Set(items.map((i) => i.variantId)).size === items.length,
      { message: 'Each size can appear only once per order' }
    ),
});