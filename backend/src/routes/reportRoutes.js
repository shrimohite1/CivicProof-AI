import { Router } from 'express';
import {
  getReports,
  getReportDetail,
  createReport,
} from '../controllers/reportController.js';
import { authenticate } from '../middleware/auth.js';
import { uploadImage, validateUploadedImages } from '../middleware/upload.js';
import { aiWriteRateLimiter } from '../middleware/rateLimiter.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(getReports));
router.get('/:reportId', asyncHandler(getReportDetail));
router.post(
  '/',
  aiWriteRateLimiter,
  uploadImage.single('image'),
  validateUploadedImages,
  asyncHandler(createReport)
);

export default router;
