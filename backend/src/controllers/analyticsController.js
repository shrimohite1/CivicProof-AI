import {
  listReports,
  listAllResolutionEvidence,
  getSystemMode,
} from '../services/dataStore.js';
import { ALLOWED_CATEGORIES, ALLOWED_SEVERITIES } from '../utils/validators.js';

export async function getAnalytics(req, res) {
  const reports = await listReports();
  const evidence = await listAllResolutionEvidence();
  const mode = getSystemMode();

  const total = reports.length;
  const resolved = reports.filter((r) => r.status === 'Resolved').length;
  const open = reports.filter((r) =>
    ['Submitted', 'Under Review', 'Approved', 'In Progress'].includes(r.status)
  ).length;
  const underReview = reports.filter((r) => r.status === 'Under Review').length;
  const awaitingVerification = reports.filter((r) => r.status === 'Awaiting Verification').length;
  const highPriority = reports.filter((r) => r.priorityScore >= 65 && r.status !== 'Resolved').length;

  const resolutionRate = total > 0 ? Number(((resolved / total) * 100).toFixed(1)) : 0;

  // Category-wise distribution
  const byCategory = ALLOWED_CATEGORIES.map((category) => {
    const matching = reports.filter((r) => r.category === category);
    return {
      category,
      shortName: category.split(' ')[0],
      total: matching.length,
      resolved: matching.filter((r) => r.status === 'Resolved').length,
      open: matching.filter((r) => r.status !== 'Resolved' && r.status !== 'Rejected').length,
    };
  });

  // Severity distribution
  const bySeverity = ALLOWED_SEVERITIES.map((severity) => ({
    severity,
    count: reports.filter((r) => r.severity === severity).length,
  }));

  // Monthly trends
  const monthMap = {};
  for (const r of reports) {
    const dt = new Date(r.createdAt);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    if (!monthMap[key]) {
      monthMap[key] = { month: key, submitted: 0, resolved: 0 };
    }
    monthMap[key].submitted += 1;
    if (r.status === 'Resolved') {
      monthMap[key].resolved += 1;
    }
  }
  const monthlyTrends = Object.values(monthMap).sort((a, b) => a.month.localeCompare(b.month));

  // Area-wise distribution
  const areaMap = {};
  for (const r of reports) {
    const area = r.area || 'CivicGrid Sector';
    if (!areaMap[area]) {
      areaMap[area] = { area, total: 0, avgPriority: 0, sumPriority: 0 };
    }
    areaMap[area].total += 1;
    areaMap[area].sumPriority += Number(r.priorityScore) || 0;
  }
  const byArea = Object.values(areaMap)
    .map((a) => ({
      area: a.area,
      total: a.total,
      avgPriority: Math.round(a.sumPriority / Math.max(1, a.total)),
    }))
    .sort((a, b) => b.total - a.total);

  return res.json({
    summary: {
      total,
      open,
      underReview,
      awaitingVerification,
      resolved,
      highPriority,
      resolutionRate,
      verifiedEvidenceCount: evidence.filter((e) => e.humanVerified).length,
    },
    byCategory,
    bySeverity,
    monthlyTrends,
    byArea,
    systemMode: mode,
    dataLabel: mode.isDemoMode
      ? 'Fictional Demo Dataset (CivicGrid Demo City)'
      : 'Live Cloud Firestore Dataset',
  });
}
