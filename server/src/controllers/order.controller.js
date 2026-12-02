import mongoose from 'mongoose';
import { Order } from '../models/order.model.js';
import { Product } from '../models/product.model.js';
import { ApiError } from '../utils/ApiError.js';

export const createOrder = async (req, res) => {
  const { customerName, customerPhone, items } = req.body;

  const session = await mongoose.startSession();
  try {
    let order;

    // Everything inside runs as one unit: all of it happens, or none of it
    await session.withTransaction(async () => {
      const orderItems = [];
      let totalAmount = 0;

      for (const { productId, variantId, quantity } of items) {
        // Subtract stock only if enough is left. Check and subtract are one atomic step.
        // Returns the product as it was BEFORE the update, which gives us the price charged.
        const product = await Product.findOneAndUpdate(
          {
            _id: productId,
            isActive: true,
            variants: { $elemMatch: { _id: variantId, stock: { $gte: quantity } } },
          },
          { $inc: { 'variants.$.stock': -quantity } },
          { session }
        );

        // No match: not enough stock, or the product/size does not exist.
        // Throwing here cancels the whole transaction.
        if (!product) {
          throw new ApiError(409, 'Not enough stock, or an item is unavailable');
        }

        const variant = product.variants.id(variantId);

        orderItems.push({
          product: product._id,
          variantId: variant._id,
          name: product.name,
          sku: variant.sku,
          unit: variant.unit,
          unitPrice: variant.price, // snapshot of the price charged
          quantity,
        });
        totalAmount += variant.price * quantity;
      }

      [order] = await Order.create(
        [{ createdBy: req.user._id, customerName, customerPhone, items: orderItems, totalAmount }],
        { session }
      );
    });

    res.status(201).json({ order });
  } finally {
    // Always release the session, whether the order succeeded or failed
    await session.endSession();
  }
};