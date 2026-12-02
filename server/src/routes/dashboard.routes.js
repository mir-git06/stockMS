import { Router } from 'express';
import { getDashboard } from '../controllers/dashboard.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

// Admins get everything, staff get their own sales (the controller decides)
router.get('/', authenticate, getDashboard);

export default router;
