import { z } from 'zod';

const baseFields = z.object({
  name: z.string().trim().min(1, 'Name is required').max(200),
  sku: z.string().trim().toUpperCase().min(1, 'SKU is required').max(50),
  price: z.number().int().min(0),
  stock: z.number().int().min(0),
  lowStockLevel: z.number().int().min(0),
});

export const createProductSchema = baseFields.extend({
  stock: z.number().int().min(0).default(0),
  lowStockLevel: z.number().int().min(0).default(10),
});

export const updateProductSchema = baseFields
  .partial() // for update, all fields are optional
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required',
  });

  //refine: an empty update is rejected