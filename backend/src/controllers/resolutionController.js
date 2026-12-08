import crypto from 'crypto';
import {
  getReportById,
  updateReportRecord,
  listResolutionEvidenceByReport,
  createResolutionEvidenceRecord,
  updateResolutionEvidenceRecord,
  saveUploadedImage,
  createAuditLog,
} from '../services/dataStore.js';
import { compareResolutionEvidence } from '../services/aiService.js';
import { sanitizeText, isValidResourceId } from '../utils/validators.js';

export async function getResolutionEvidence(req, res) {
  const { reportId } = req.params;
  if (!isValidResourceId(reportId)) {
    return res.status(400).json({ error: 'Invalid report identifier.' });
  }
  const evidence = await listResolutionEvidenceByReport(reportId);
  return res.json({ evidence });
}

export async function submitResolutionEvidence(req, res) {
  const { reportId } = req.params;
  if (!isValidResourceId(reportId)) {
    return res.status(400).json({ error: 'Invalid report identifier.' });
  }
  const notes = sanitizeText(req.body.notes || '', 1000);
  const humanVerified = req.body.humanVerified === 'true' || req.body.humanVerified === true;

  const report = await getReportById(reportId);
  if (!report) {
    return res.status(404).json({ error: 'Report not found.' });
  }

  const beforeFile = req.files?.beforeImage?.[0] || null;
  const afterFile = req.files?.afterImage?.[0] || null;

  if (!afterFile) {
    return res.status(400).json({ error: 'An "After" repair image is required.' });
  }
  if (notes.length < 10) {
    return res.status(400).json({ error: 'Resolution notes must be at least 10 characters.' });
  }

  const beforeImageUrl = beforeFile
    ? await saveUploadedImage(beforeFile.buffer, beforeFile.mimetype, 'resolutions', reportId)
    : report.imageUrl || null;

  const afterImageUrl = await saveUploadedImage(
    afterFile.buffer,
    afterFile.mimetype,
    'resolutions',
    reportId
  );

  // Run AI comparison (never auto-resolves without humanVerified === true)
  const aiComparison = await compareResolutionEvidence({
    report,
    notes,
    beforeBuffer: beforeFile?.buffer || null,
    beforeMimeType: beforeFile?.mimetype || null,
    afterBuffer: afterFile.buffer,
    afterMimeType: afterFile.mimetype,
  });

  const now = new Date().toISOString();
  const evidence = {
    evidenceId: `EVID-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    reportId,
    beforeImageUrl,
    afterImageUrl,
    notes,
    aiComparison,
    humanVerified,
    verifiedBy: req.user.uid,
    verifiedByName: req.user.name,
    verifiedAt: now,
  };

  await createResolutionEvidenceRecord(evidence);

  // Safety rule: never auto-resolve purely from AI output; require explicit human verification
  const nextStatus = humanVerified ? 'Resolved' : 'Awaiting Verification';
  const updatedReport = await updateReportRecord(reportId, {
    status: nextStatus,
    adminNotes: notes,
  });

  await createAuditLog({
    logId: `LOG-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    adminId: req.user.uid,
    adminName: req.user.name,
    action: humanVerified ? 'VERIFIED_RESOLUTION' : 'UPLOADED_RESOLUTION_EVIDENCE',
    reportId,
    details: humanVerified
      ? `Uploaded before/after evidence (${evidence.evidenceId}) and confirmed human verification -> Resolved.`
      : `Uploaded before/after evidence (${evidence.evidenceId}); awaiting final human verification.`,
    timestamp: now,
  });

  return res.status(201).json({
    evidence,
    report: updatedReport,
  });
}

export async function confirmHumanVerification(req, res) {
  const { evidenceId } = req.params;
  const { reportId } = req.body;
  if (!isValidResourceId(evidenceId) || !isValidResourceId(reportId)) {
    return res.status(400).json({ error: 'Invalid evidence or report identifier.' });
  }

  const report = await getReportById(reportId);
  if (!report) {
    return res.status(404).json({ error: 'Report not found.' });
  }

  const now = new Date().toISOString();
  const updatedEvidence = await updateResolutionEvidenceRecord(evidenceId, {
    humanVerified: true,
    verifiedBy: req.user.uid,
    verifiedByName: req.user.name,
    verifiedAt: now,
  });

  if (!updatedEvidence) {
    return res.status(404).json({ error: 'Resolution evidence record not found.' });
  }

  const updatedReport = await updateReportRecord(reportId, { status: 'Resolved' });

  await createAuditLog({
    logId: `LOG-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    adminId: req.user.uid,
    adminName: req.user.name,
    action: 'VERIFIED_RESOLUTION',
    reportId,
    details: `Administrator manually confirmed verification for ${evidenceId}; report marked Resolved.`,
    timestamp: now,
  });

  return res.json({ evidence: updatedEvidence, report: updatedReport });
}
