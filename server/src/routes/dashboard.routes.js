import { Router } from 'express';
import { getDashboard } from '../controllers/dashboard.controller.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();

// The dashboard is for admins only
router.get('/', authenticate, authorize('admin'), getDashboard);

export default router;