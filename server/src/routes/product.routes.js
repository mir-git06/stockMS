import { Router } from 'express';
import { createProduct, listProducts, getProduct, updateProduct, deleteProduct, addVariant, addStock, updateVariant, restoreProduct, setProductImage } from '../controllers/product.controller.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { imageUpload, checkImageContent } from '../middleware/upload.middleware.js';
import { validate, validateId } from '../middleware/validate.middleware.js';
import { createProductSchema,updateProductSchema, addVariantSchema, addStockSchema,updateVariantSchema } from '../validators/product.validators.js';

const router = Router();

router.use(authenticate);

router.get('/', listProducts);
router.get('/:id', validateId('id'), getProduct);
router.post('/', authorize('admin'), validate
(createProductSchema), createProduct);

router.patch('/:id', authorize('admin'), validateId('id'), validate(updateProductSchema), updateProduct);
router.delete('/:id', authorize('admin'), validateId('id'), deleteProduct);


router.post('/:id/variants', authorize('admin'), validateId('id'), validate(addVariantSchema), addVariant);


router.patch('/:id/variants/:variantId/stock', authorize('admin'), validateId('id', 'variantId'), validate(addStockSchema), addStock);

router.patch('/:id/variants/:variantId', authorize('admin'), validateId('id', 'variantId'), validate(updateVariantSchema), updateVariant);

router.patch('/:id/restore', authorize('admin'), validateId('id'), restoreProduct);

// Photo upload. Role and id are checked first, so nothing is saved for a rejected request.
router.post('/:id/image', authorize('admin'), validateId('id'), imageUpload, checkImageContent, setProductImage);

export default router;