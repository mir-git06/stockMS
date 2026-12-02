import mongoose from 'mongoose';
import { Order } from '../models/order.model.js';
import { Product } from '../models/product.model.js';
import { ApiError } from '../utils/ApiError.js';

export const createOrder = async (req, res) => {
  const { customerName, customerPhone, items, paymentMethod } = req.body;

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
          unit: `${variant.size} ${variant.unit}`,
          unitPrice: variant.price, // snapshot of the price charged
          quantity,
        });
        totalAmount += variant.price * quantity;
      }

      [order] = await Order.create(
        [{ createdBy: req.user._id, customerName, customerPhone, items: orderItems, totalAmount, paymentMethod }],
        { session }
      );
    });

    res.status(201).json({ order });
  } finally {
    // Always release the session, whether the order succeeded or failed
    await session.endSession();
  }
};


export const listOrders = async (req, res) => {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  
    // Admin sees every order. Staff see only the ones they created.
    const filter = req.user.role === 'admin' ? {} : { createdBy: req.user._id };
  
    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('createdBy', 'name email'),
      Order.countDocuments(filter),
    ]);
  
    res.json({ orders, page, limit, total, totalPages: Math.ceil(total / limit) });
  };
  
  export const getOrder = async (req, res) => {
    const filter = { _id: req.params.id };
    if (req.user.role !== 'admin') filter.createdBy = req.user._id;
  
    const order = await Order.findOne(filter).populate('createdBy', 'name email');
    if (!order) throw new ApiError(404, 'Order not found');
    res.json({ order });
  };


  const CANCEL_WINDOW_MS = 24 * 60 * 60 * 1000; // staff can cancel within 24 hours


  export const cancelOrder = async (req, res) => {
    const session = await mongoose.startSession();
    try {
      let order;
  
      await session.withTransaction(async () => {
        // Staff may only cancel their own orders
        const filter = { _id: req.params.id, status: 'placed' };
        if (req.user.role !== 'admin') filter.createdBy = req.user._id;
  
        // Mark it cancelled only if it is still 'placed'. Doing this first means
        // a second cancel attempt matches nothing, so stock is never restored twice.
        order = await Order.findOneAndUpdate(
          filter,
          { $set: { status: 'cancelled', cancelledAt: new Date(), cancelledBy: req.user._id } },
          { new: true, session }
        );
  
        if (!order) throw new ApiError(404, 'Order not found or already cancelled');
  
        // Staff have a 24-hour window. Throwing rolls the status change back.
        const age = Date.now() - order.createdAt.getTime();
        if (req.user.role !== 'admin' && age > CANCEL_WINDOW_MS) {
          throw new ApiError(403, 'Staff can only cancel orders within 24 hours');
        }
  
        // Put the stock back on each variant that was sold
        for (const item of order.items) {
          await Product.updateOne(
            { _id: item.product, 'variants._id': item.variantId },
            { $inc: { 'variants.$.stock': item.quantity } },
            { session }
          );
        }
      });
  
      res.json({ order });
    } finally {
      await session.endSession();
    }
  };


