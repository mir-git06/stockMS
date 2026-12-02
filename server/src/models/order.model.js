import mongoose from 'mongoose';

const wholeNumber = {
  validator: Number.isInteger,
  message: '{PATH} must be a whole number',
};

// A snapshot of what was sold. Name, SKU and price are copied at order time,
// so later product edits never change a past order.
const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    variantId: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    sku: { type: String, required: true },
    unit: { type: String, required: true },
    unitPrice: { type: Number, required: true, min: 0, validate: wholeNumber },
    quantity: { type: Number, required: true, min: 1, validate: wholeNumber },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, required: true, trim: true },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (items) => items.length > 0,
        message: 'An order needs at least one item',
      },
    },
    // total charged, in paise, calculated by the server
    totalAmount: { type: Number, required: true, min: 0, validate: wholeNumber },
    // how the customer paid
    paymentMethod: { type: String, enum: ['cash', 'upi', 'card'], required: true },
    status: { type: String, enum: ['placed', 'cancelled'], default: 'placed' },
    cancelledAt: Date,
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// Staff list their own orders, newest first
orderSchema.index({ createdBy: 1, createdAt: -1 });
// Dashboard: orders per day, filtered by status
orderSchema.index({ status: 1, createdAt: -1 });

export const Order = mongoose.model('Order', orderSchema);