import { Router } from 'express';
import {
  getResolutionEvidence,
  submitResolutionEvidence,
  confirmHumanVerification,
} from '../controllers/resolutionController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { uploadImage, validateUploadedImages } from '../middleware/upload.js';
import { aiWriteRateLimiter } from '../middleware/rateLimiter.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.use(authenticate);

router.get('/:reportId', asyncHandler(getResolutionEvidence));
router.post(
  '/:reportId',
  requireRole('admin'),
  aiWriteRateLimiter,
  uploadImage.fields([
    { name: 'beforeImage', maxCount: 1 },
    { name: 'afterImage', maxCount: 1 },
  ]),
  validateUploadedImages,
  asyncHandler(submitResolutionEvidence)
);
router.post('/:evidenceId/verify', requireRole('admin'), asyncHandler(confirmHumanVerification));

export default router;
