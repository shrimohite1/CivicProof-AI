import { Router } from 'express';
import {
  register,
  login,
  syncFirebaseSession,
  getMe,
  getPublicSystemStatus,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.get('/status', getPublicSystemStatus);
router.post('/register', authRateLimiter, asyncHandler(register));
router.post('/login', authRateLimiter, asyncHandler(login));
router.post('/session', authenticate, asyncHandler(syncFirebaseSession));
router.get('/me', authenticate, asyncHandler(getMe));

export default router;
