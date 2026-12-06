import { inferAreaAndImpact } from '../utils/geo.js';

const SEVERITY_POINTS = {
  Critical: 40,
  High: 30,
  Medium: 18,
  Low: 8,
};

/**
 * Smart Priority Engine:
 * Transparent 0-100 scoring system using:
 * 1. Estimated severity (up to 40 pts)
 * 2. Number of duplicate/corroborating reports (up to 24 pts)
 * 3. Location impact (up to 20 pts)
 * 4. Verification & evidence status (up to 16 pts)
 */
export function computePriorityScore({
  severity = 'Medium',
  duplicateCount = 0,
  latitude,
  longitude,
  address = '',
  description = '',
  hasImage = false,
  aiConfidence = 0.7,
  status = 'Submitted',
}) {
  const reasons = [];

  // 1. Severity component (max 40)
  const severityPts = SEVERITY_POINTS[severity] ?? 18;
  reasons.push({
    factor: 'Estimated Severity',
    points: severityPts,
    maxPoints: 40,
    detail: `Issue severity estimated as "${severity}"`,
  });

  // 2. Duplicate / Corroboration component (max 24)
  const effectiveDupes = Math.max(0, Number(duplicateCount) || 0);
  const duplicatePts = Math.min(24, effectiveDupes * 8);
  reasons.push({
    factor: 'Corroborating Duplicates',
    points: duplicatePts,
    maxPoints: 24,
    detail:
      effectiveDupes > 0
        ? `${effectiveDupes} related report${effectiveDupes > 1 ? 's' : ''} clustered or flagged nearby`
        : 'Single standalone report so far',
  });

  // 3. Location impact component (max 20)
  const areaInfo = inferAreaAndImpact(latitude, longitude, address, description);
  const locationPts = Math.min(20, areaInfo.impactScore);
  reasons.push({
    factor: 'Location Public Impact',
    points: locationPts,
    maxPoints: 20,
    detail: `${areaInfo.area}: ${areaInfo.impactReason}`,
  });

  // 4. Verification & Evidence status component (max 16)
  let verificationPts = 0;
  const verificationNotes = [];
  if (hasImage) {
    verificationPts += 8;
    verificationNotes.push('photo attached (+8)');
  }
  if (aiConfidence >= 0.75) {
    verificationPts += 4;
    verificationNotes.push(`AI confidence ${Math.round(aiConfidence * 100)}% (+4)`);
  }
  if (['Approved', 'In Progress', 'Awaiting Verification'].includes(status)) {
    verificationPts += 4;
    verificationNotes.push(`admin-reviewed status: ${status} (+4)`);
  }
  verificationPts = Math.min(16, verificationPts);
  reasons.push({
    factor: 'Evidence & Verification Status',
    points: verificationPts,
    maxPoints: 16,
    detail: verificationNotes.length > 0 ? verificationNotes.join(', ') : 'Awaiting photo or admin verification',
  });

  const priorityScore = Math.min(100, severityPts + duplicatePts + locationPts + verificationPts);

  let priorityLevel = 'Low';
  if (priorityScore >= 75) priorityLevel = 'Critical';
  else if (priorityScore >= 55) priorityLevel = 'High';
  else if (priorityScore >= 35) priorityLevel = 'Medium';

  return {
    priorityScore,
    priorityLevel,
    area: areaInfo.area,
    reasons,
    disclaimer:
      'Automated triage priority score for operational ordering only; does not represent an official government assessment.',
  };
}
