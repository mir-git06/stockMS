import { Router } from 'express';
import { createOrder,listOrders,getOrder } from '../controllers/order.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { createOrderSchema } from '../validators/order.validators.js';

const router = Router();

// Any logged-in user (admin or staff) can place orders
router.use(authenticate);

router.post('/', validate(createOrderSchema), createOrder);

router.get('/', listOrders);
router.get('/:id', validateId('id'), getOrder);

export default router;