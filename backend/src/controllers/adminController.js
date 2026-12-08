import crypto from 'crypto';
import {
  listReportsByDuplicateGroup,
  getReportById,
  updateReportRecord,
  groupDuplicatesAtomic,
  listResolutionEvidenceByReport,
  createAuditLog,
  listAuditLogs,
  resetDemoData,
  getSystemMode,
} from '../services/dataStore.js';
import { computePriorityScore } from '../services/priorityService.js';
import { ALLOWED_STATUSES, ALLOWED_SEVERITIES, sanitizeText, isValidResourceId } from '../utils/validators.js';

export async function updateReportStatus(req, res) {
  const { reportId } = req.params;
  if (!isValidResourceId(reportId)) {
    return res.status(400).json({ error: 'Invalid report identifier.' });
  }
  const { status, severity, adminNotes } = req.body;

  const report = await getReportById(reportId);
  if (!report) {
    return res.status(404).json({ error: 'Report not found.' });
  }

  if (status && !ALLOWED_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Invalid status. Allowed: ${ALLOWED_STATUSES.join(', ')}` });
  }
  if (severity && !ALLOWED_SEVERITIES.includes(severity)) {
    return res.status(400).json({ error: `Invalid severity. Allowed: ${ALLOWED_SEVERITIES.join(', ')}` });
  }

  const nextStatus = status || report.status;
  if (nextStatus === 'Resolved') {
    const evidence = await listResolutionEvidenceByReport(reportId);
    const hasHumanVerified = evidence.some((e) => e.humanVerified === true);
    if (!hasHumanVerified) {
      return res.status(400).json({
        error:
          'Resolution requires human-verified before/after evidence. Use the Resolution Verification panel first.',
      });
    }
  }

  const nextSeverity = severity || report.severity;
  let groupCount = 0;
  if (report.duplicateGroupId) {
    const groupMembers = await listReportsByDuplicateGroup(report.duplicateGroupId);
    groupCount = Math.max(0, groupMembers.length - 1);
  } else {
    groupCount = (report.potentialDuplicates || []).filter(
      (d) => d.reviewStatus !== 'Dismissed'
    ).length;
  }

  const priority = computePriorityScore({
    severity: nextSeverity,
    duplicateCount: groupCount,
    latitude: report.latitude,
    longitude: report.longitude,
    address: report.address,
    description: report.description,
    hasImage: Boolean(report.imageUrl),
    aiConfidence: report.aiAnalysis?.confidenceScore || 0.7,
    status: nextStatus,
  });

  const updated = await updateReportRecord(reportId, {
    status: nextStatus,
    severity: nextSeverity,
    adminNotes: adminNotes !== undefined ? sanitizeText(adminNotes, 500) : report.adminNotes,
    priorityScore: priority.priorityScore,
    priorityLevel: priority.priorityLevel,
    priorityBreakdown: priority,
  });

  await createAuditLog({
    logId: `LOG-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    adminId: req.user.uid,
    adminName: req.user.name,
    action: `STATUS_${nextStatus.toUpperCase().replace(/\s+/g, '_')}`,
    reportId,
    details: `Updated status to "${nextStatus}" (severity: ${nextSeverity})${
      adminNotes ? ` — Notes: ${sanitizeText(adminNotes, 120)}` : ''
    }`,
    timestamp: new Date().toISOString(),
  });

  return res.json({ report: updated });
}

export async function reviewDuplicateCandidate(req, res) {
  const { reportId } = req.params;
  const { targetReportId, decision } = req.body;
  if (!isValidResourceId(reportId) || !isValidResourceId(targetReportId)) {
    return res.status(400).json({ error: 'Invalid report identifier.' });
  }

  if (!['confirm', 'dismiss'].includes(decision)) {
    return res.status(400).json({ error: 'Decision must be "confirm" or "dismiss".' });
  }

  const report = await getReportById(reportId);
  const target = await getReportById(targetReportId);
  if (!report || !target) {
    return res.status(404).json({ error: 'Report or target duplicate not found.' });
  }

  if (decision === 'dismiss') {
    const updatedPotential = (report.potentialDuplicates || []).map((d) =>
      d.targetReportId === targetReportId ? { ...d, reviewStatus: 'Dismissed' } : d
    );
    const updated = await updateReportRecord(reportId, { potentialDuplicates: updatedPotential });

    await createAuditLog({
      logId: `LOG-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      adminId: req.user.uid,
      adminName: req.user.name,
      action: 'DISMISSED_DUPLICATE',
      reportId,
      details: `Dismissed duplicate suggestion linking to ${targetReportId}`,
      timestamp: new Date().toISOString(),
    });

    return res.json({ report: updated });
  }

  const groupId =
    target.duplicateGroupId ||
    report.duplicateGroupId ||
    `GRP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const updatedPotential = (report.potentialDuplicates || []).map((d) =>
    d.targetReportId === targetReportId ? { ...d, reviewStatus: 'Confirmed & Grouped' } : d
  );

  const auditEntry = {
    logId: `LOG-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    adminId: req.user.uid,
    adminName: req.user.name,
    action: 'GROUPED_DUPLICATES',
    reportId,
    details: `Confirmed duplicate with ${targetReportId} under group ${groupId}`,
    timestamp: new Date().toISOString(),
  };

  const result = await groupDuplicatesAtomic({
    reportId,
    targetReportId,
    groupId,
    updatedPotential,
    computePriorityFn: (doc, dupCount) =>
      computePriorityScore({
        severity: doc.severity,
        duplicateCount: dupCount,
        latitude: doc.latitude,
        longitude: doc.longitude,
        address: doc.address,
        description: doc.description,
        hasImage: Boolean(doc.imageUrl),
        aiConfidence: doc.aiAnalysis?.confidenceScore || 0.75,
        status: doc.status,
      }),
    auditEntry,
  });

  if (!result) {
    return res.status(404).json({ error: 'Report or target duplicate not found.' });
  }

  return res.json({ report: result.updatedReport, duplicateGroupId: result.groupId });
}

export async function getAuditLogs(req, res) {
  const logs = await listAuditLogs(80);
  return res.json({ auditLogs: logs });
}

export async function handleDemoReset(req, res) {
  const mode = getSystemMode();
  if (!mode.isDemoMode) {
    return res.status(403).json({ error: 'Demo reset is only permitted in Demo Mode.' });
  }
  const result = resetDemoData();
  return res.json(result);
}
