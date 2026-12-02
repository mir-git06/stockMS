import { Router } from 'express';
import { createStaff, listStaff } from '../controllers/user.controller.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { createStaffSchema } from '../validators/user.validators.js';

const router = Router();

// Every route here is admin-only
router.use(authenticate, authorize('admin'));

router.get('/', listStaff);
router.post('/', validate(createStaffSchema), createStaff);

export default router;