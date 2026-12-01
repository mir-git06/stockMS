import mongoose from 'mongoose';

const wholeNumber = {
  validator: Number.isInteger,
  message: '{PATH} must be a whole number',
};

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    // price is stored in paise (integer) to avoid decimal rounding errors
    price: { type: Number, required: true, min: 0, validate: wholeNumber },
    stock: { type: Number, required: true, min: 0, default: 0, validate: wholeNumber },
    lowStockLevel: { type: Number, required: true, min: 0, default: 10, validate: wholeNumber },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Product = mongoose.model('Product', productSchema);