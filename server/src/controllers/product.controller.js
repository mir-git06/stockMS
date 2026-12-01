import { Product } from '../models/product.model.js';

export const createProduct = async (req, res) => {
  const product = await Product.create(req.body);
  res.status(201).json({ product });
};