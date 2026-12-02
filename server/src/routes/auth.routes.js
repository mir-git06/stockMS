import {Router} from 'express';
import {login, getMe} from '../controllers/auth.controller.js';
import {validate} from '../middleware/validate.middleware.js';
import {loginSchema} from '../validators/auth.validators.js';

import { authenticate } from '../middleware/auth.middleware.js';

import rateLimit from 'express-rate-limit';

const router = Router();
// At most 10 login attempts per 15 minutes from one IP address
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: { message: 'Too many login attempts, please try again later' },
  });

router.post('/login',loginLimiter, validate(loginSchema), login);

router.get('/me', authenticate, getMe);

export default router;