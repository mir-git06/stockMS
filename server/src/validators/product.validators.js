import { z } from 'zod';

const nameField = z.string().trim().min(1, 'Name is required').max(200);

const variantBase = z.object({
  sku: z.string().trim().toUpperCase().min(1, 'SKU is required').max(50),
  unit: z.string().trim().min(1, 'Unit is required').max(30),
  price: z.number().int().min(0),
  stock: z.number().int().min(0),
  lowStockLevel: z.number().int().min(0),
});

// Defaults apply only when a variant is created, never on updates
const newVariant = variantBase.extend({
  stock: z.number().int().min(0).default(0),
  lowStockLevel: z.number().int().min(0).default(10),
});

const hasUniqueSkus = (variants) =>
  new Set(variants.map((v) => v.sku)).size === variants.length;

export const createProductSchema = z.object({
  name: nameField,
  variants: z
    .array(newVariant)
    .default([])
    .refine(hasUniqueSkus, { message: 'Duplicate SKU within the product' }),
});

export const updateProductSchema = z.object({ name: nameField });

export const addVariantSchema = newVariant;

export const updateVariantSchema = variantBase
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required',
  });