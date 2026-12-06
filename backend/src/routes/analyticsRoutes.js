import { Router } from 'express';
import { getAnalytics } from '../controllers/analyticsController.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.get('/public', asyncHandler(getAnalytics));
router.get('/', authenticate, asyncHandler(getAnalytics));

export default router;
