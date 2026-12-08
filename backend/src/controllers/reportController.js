import crypto from 'crypto';
import {
  listReports,
  listReportsByDuplicateGroup,
  listDuplicateCandidatePool,
  getReportById,
  createReportRecord,
  saveUploadedImage,
  listResolutionEvidenceByReport,
  listAuditLogsByReport,
} from '../services/dataStore.js';
import { analyzeCivicIssue } from '../services/aiService.js';
import {
  detectPotentialDuplicates,
  extractImageCharacteristics,
} from '../services/duplicateService.js';
import { computePriorityScore } from '../services/priorityService.js';
import { validateReportPayload, sanitizeText, isValidResourceId } from '../utils/validators.js';

function sanitizeReportForViewer(report, user) {
  if (!report) return report;
  if (user.role === 'admin' || report.userId === user.uid) {
    return report;
  }
  const { userId: _omittedUserId, ...rest } = report;
  return {
    ...rest,
    reporterName: report.isDemo ? 'Demo Citizen' : 'Community Member',
  };
}

export async function getReports(req, res) {
  const { category, status, mine, search } = req.query;

  let reports = await listReports({
    userId: mine === 'true' ? req.user.uid : null,
    category: category && category !== 'All' ? sanitizeText(category, 60) : null,
    status: status && status !== 'All' ? sanitizeText(status, 40) : null,
  });

  if (search) {
    const q = sanitizeText(search, 100).toLowerCase();
    reports = reports.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        (r.address || '').toLowerCase().includes(q) ||
        r.reportId.toLowerCase().includes(q)
    );
  }

  return res.json({
    reports: reports.map((r) => sanitizeReportForViewer(r, req.user)),
  });
}

export async function getReportDetail(req, res) {
  const { reportId } = req.params;
  if (!isValidResourceId(reportId)) {
    return res.status(400).json({ error: 'Invalid report identifier.' });
  }
  const report = await getReportById(reportId);
  if (!report) {
    return res.status(404).json({ error: 'Report not found.' });
  }

  const groupRaw = report.duplicateGroupId
    ? await listReportsByDuplicateGroup(report.duplicateGroupId)
    : [];
  const groupReports = groupRaw
    .filter((r) => r.reportId !== report.reportId)
    .map((r) => sanitizeReportForViewer(r, req.user));

  const resolutionEvidence = await listResolutionEvidenceByReport(reportId);
  const auditLogs = req.user.role === 'admin' ? await listAuditLogsByReport(reportId) : [];

  return res.json({
    report: sanitizeReportForViewer(report, req.user),
    groupReports,
    resolutionEvidence,
    auditLogs,
  });
}

export async function createReport(req, res) {
  const validation = validateReportPayload(req.body);
  if (!validation.valid) {
    return res.status(400).json({ error: validation.errors.join(' ') });
  }

  const { title, description, category, address, latitude, longitude } = validation.data;
  const imageFile = req.file || null;
  const imageMeta = imageFile
    ? extractImageCharacteristics(imageFile.buffer, imageFile.mimetype)
    : null;

  const imageUrl = imageFile
    ? await saveUploadedImage(imageFile.buffer, imageFile.mimetype, 'reports', req.user.uid)
    : null;

  const aiAnalysis = await analyzeCivicIssue({
    title,
    description,
    selectedCategory: category,
    imageBuffer: imageFile?.buffer || null,
    imageMimeType: imageFile?.mimetype || null,
    imageMeta,
  });

  const reportId = `REP-${new Date().getFullYear()}-${crypto
    .randomBytes(3)
    .toString('hex')
    .toUpperCase()}`;

  const draftReport = {
    reportId,
    userId: req.user.uid,
    reporterName: req.user.name,
    title,
    description,
    category,
    imageUrl,
    imageMeta,
    latitude,
    longitude,
    address,
    severity: aiAnalysis.estimatedSeverity,
    status: 'Submitted',
  };

  // Bounded candidate pool query instead of full-collection scan
  const existingReports = await listDuplicateCandidatePool(100);
  const potentialDuplicates = await detectPotentialDuplicates(draftReport, existingReports);

  const priority = computePriorityScore({
    severity: aiAnalysis.estimatedSeverity,
    duplicateCount: potentialDuplicates.length,
    latitude,
    longitude,
    address,
    description,
    hasImage: Boolean(imageUrl),
    aiConfidence: aiAnalysis.confidenceScore,
    status: 'Submitted',
  });

  const now = new Date().toISOString();
  const fullReport = {
    ...draftReport,
    area: priority.area,
    aiAnalysis,
    priorityScore: priority.priorityScore,
    priorityLevel: priority.priorityLevel,
    priorityBreakdown: priority,
    duplicateGroupId: null,
    potentialDuplicates,
    adminNotes: '',
    isDemo: false,
    createdAt: now,
    updatedAt: now,
  };

  await createReportRecord(fullReport);

  return res.status(201).json({
    report: fullReport,
    aiAnalysis,
    potentialDuplicates,
    priorityBreakdown: priority,
  });
}
