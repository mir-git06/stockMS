import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

export const createOrderSchema = z.object({
    customerName: z.string().trim().min(1, 'Customer name is required').max(100),
     customerPhone: z.string().trim().regex(/^\d{10}$/, 'Customer phone must be 10 digits'),
  paymentMethod: z.enum(['cash', 'upi', 'card']),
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