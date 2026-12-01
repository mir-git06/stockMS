import { Router } from 'express';
import { createProduct } from '../controllers/product.controller.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { createProductSchema } from '../validators/product.validators.js';

const router = Router();

router.use(authenticate);

router.post('/', authorize('admin'), validate(createProductSchema), createProduct);

export default router;