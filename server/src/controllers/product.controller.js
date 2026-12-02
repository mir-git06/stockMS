import fs from 'node:fs';
import path from 'node:path';
import { Product } from '../models/product.model.js';
import { ApiError } from '../utils/ApiError.js';
import { UPLOAD_DIR } from '../middleware/upload.middleware.js';
import mongoose from 'mongoose';


// Makes search text safe, so characters like . or * are treated as plain text, not regex patterns
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const createProduct = async (req, res) => {
  // req.body is already validated and cleaned, so it is safe to save directly
  const product = await Product.create(req.body);
  res.status(201).json({ product });
};

export const listProducts = async (req, res) => {
  // Pagination: default page 1, 20 per page, never more than 100 per page
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

  // Only accept plain text, so nobody can send ?search[x]=1 to inject query operators
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    // Normally only active products are listed. Admins can ask for the removed ones instead.
    const showRemoved = req.query.removed === 'true';
    if (showRemoved && req.user.role !== 'admin') {
      throw new ApiError(403, 'Only admins can see removed products');
    }
    const filter = { isActive: !showRemoved };

  if (search) {
    const safe = escapeRegex(search);
    filter.$or = [
      // Name: contains the text, ignoring upper/lower case
      { name: { $regex: safe, $options: 'i' } },
      // SKU: starts with the text. SKUs are stored uppercase, so this can use the SKU index
      { 'variants.sku': { $regex: `^${safe.toUpperCase()}` } },
    ];
  }

  // Fetch one page and the total count at the same time
  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort({ name: 1, _id: 1 }) // _id keeps the order stable between pages
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  res.json({ products, page, limit, total, totalPages: Math.ceil(total / limit) });
};

export const getProduct = async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, isActive: true });
  if (!product) throw new ApiError(404, 'Product not found');
  res.json({ product });
};


export const updateProduct = async (req, res) => {
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, isActive: true },
    { $set: req.body }, // body only contains the validated name
    { new: true, runValidators: true }
  );
  if (!product) throw new ApiError(404, 'Product not found');
  res.json({ product });
};

// Soft delete: the product is hidden but kept, so past orders still refer to it
export const deleteProduct = async (req, res) => {
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, isActive: true },
    { $set: { isActive: false } }
  );
  if (!product) throw new ApiError(404, 'Product not found');
  res.status(204).send();
};

export const addVariant = async (req, res) => {
  const product = await Product.findOneAndUpdate(
    // the $ne condition makes this fail if the product already has this SKU
    { _id: req.params.id, isActive: true, 'variants.sku': { $ne: req.body.sku } },
    { $push: { variants: req.body } },
    { new: true, runValidators: true }
  );
  if (!product) {
    throw new ApiError(404, 'Product not found, or this SKU already exists in the product');
  }
  res.status(201).json({ product });
};



export const updateVariant = async (req, res) => {
  const variantId = new mongoose.Types.ObjectId(req.params.variantId);

  // Turns { price: 100 } into { 'variants.$[v].price': 100 }, which targets one variant
  const changes = {};
  for (const [field, value] of Object.entries(req.body)) {
    changes[`variants.$[v].${field}`] = value;
  }

  const filter = { _id: req.params.id, isActive: true, 'variants._id': variantId };

  // If the SKU is changing, no OTHER variant in this product may already use it
  if (req.body.sku) {
    filter.variants = {
      $not: { $elemMatch: { sku: req.body.sku, _id: { $ne: variantId } } },
    };
  }

  const product = await Product.findOneAndUpdate(
    filter,
    { $set: changes },
    { new: true, runValidators: true, arrayFilters: [{ 'v._id': variantId }] }
  );

  if (!product) {
    throw new ApiError(404, 'Product or variant not found, or SKU already used in this product');
  }
  res.json({ product });
};

// Stock 

export const addStock = async (req, res) => {
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, isActive: true, 'variants._id': req.params.variantId },
    // $ means "the variant that matched the filter above"
    { $inc: { 'variants.$.stock': req.body.quantity } },
    { new: true }
  );
  if (!product) throw new ApiError(404, 'Product or size not found');
  res.json({ product });
};

export const restoreProduct = async (req, res) => {
  // Only matches a product that is currently removed
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, isActive: false },
    { $set: { isActive: true } },
    { new: true }
  );
  if (!product) throw new ApiError(404, 'Removed product not found');
  res.json({ product });
};

// Saves the uploaded photo of a product (admin). Uploading again replaces the old photo.
export const setProductImage = async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Choose an image to upload');

  const imageUrl = `/uploads/${req.file.filename}`;

  // Without { new: true } this returns the product as it was BEFORE the update,
  // which tells us the old photo to remove
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, isActive: true },
    { $set: { imageUrl } }
  );

  if (!product) {
    await fs.promises.unlink(req.file.path).catch(() => {}); // remove the unused upload
    throw new ApiError(404, 'Product not found');
  }

  // Remove the previous photo file, if there was one (basename keeps it inside the uploads folder)
  if (product.imageUrl) {
    await fs.promises.unlink(path.join(UPLOAD_DIR, path.basename(product.imageUrl))).catch(() => {});
  }

  res.json({ imageUrl });
};
