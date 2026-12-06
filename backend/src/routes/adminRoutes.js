import { Router } from 'express';
import {
  updateReportStatus,
  reviewDuplicateCandidate,
  getAuditLogs,
  handleDemoReset,
} from '../controllers/adminController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.use(authenticate, requireRole('admin'));

router.patch('/reports/:reportId/status', asyncHandler(updateReportStatus));
router.post('/reports/:reportId/duplicates', asyncHandler(reviewDuplicateCandidate));
router.get('/audit-logs', asyncHandler(getAuditLogs));
router.post('/demo-reset', asyncHandler(handleDemoReset));

export default router;
