import mongoose from 'mongoose';
import { UNITS } from '../constants/units.js';

const wholeNumber = {
  validator: Number.isInteger,
  message: '{PATH} must be a whole number',
};

const variantSchema = new mongoose.Schema({
  sku: { type: String, required: true, uppercase: true, trim: true },
  size: { type: Number, required: true, min: 0 },
  unit: { type: String, required: true, enum: UNITS },
  // price is stored in paise (integer) to avoid decimal rounding errors
  price: { type: Number, required: true, min: 0, validate: wholeNumber },
  stock: { type: Number, required: true, min: 0, default: 0, validate: wholeNumber },
  lowStockLevel: { type: Number, required: true, min: 0, default: 10, validate: wholeNumber },
});

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    variants: { type: [variantSchema], default: [] },
    // Path of the product photo, for example /uploads/<random>.jpg (optional)
    imageUrl: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// SKU must be unique across all products. The partial filter skips products
// that have no variants yet, so several of them can exist at the same time.
productSchema.index(
  { 'variants.sku': 1 },
  { unique: true, partialFilterExpression: { 'variants.sku': { $exists: true } } }
);

// Speeds up searching and sorting by product name
productSchema.index({ name: 1 });

export const Product = mongoose.model('Product', productSchema);