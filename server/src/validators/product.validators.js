import { z } from 'zod';
import { UNITS } from '../constants/units.js';

const nameField = z.string().trim().min(1, 'Name is required').max(200);

const variantBase = z.object({
  sku: z.string().trim().toUpperCase().min(1, 'SKU is required').max(50),
  size: z.number().positive('Size must be more than 0'),
  unit: z.enum(UNITS, { message: `Unit must be one of: ${UNITS.join(', ')}` }),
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

// Details of a size can be edited. Stock is not editable here: use the add-stock route.
export const updateVariantSchema = variantBase
  .omit({ stock: true })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required',
  });

  
// Stock can only be added here (1 or more). Orders are what reduce stock.
export const addStockSchema = z.object({
  quantity: z.number().int().min(1, 'Quantity must be at least 1').max(1000000),
});
