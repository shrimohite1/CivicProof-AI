import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  User,
  Shield,
  History,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { ISSUE_STATUSES, ISSUE_SEVERITIES } from '../utils/constants.js';
import { formatDateTime, resolveMediaUrl } from '../utils/formatters.js';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { StatusBadge, SeverityBadge } from '../components/StatusBadge.jsx';
import { AIAnalysisCard } from '../components/AIAnalysisCard.jsx';
import { PriorityBreakdown } from '../components/PriorityBreakdown.jsx';
import { DuplicateAlertPanel } from '../components/DuplicateAlertPanel.jsx';
import { ResolutionVerificationPanel } from '../components/ResolutionVerificationPanel.jsx';

export function ReportDetailPage() {
  const { reportId } = useParams();
  const { isAdmin } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusInput, setStatusInput] = useState('');
  const [severityInput, setSeverityInput] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);
  const [adminMsg, setAdminMsg] = useState('');
  const [adminErr, setAdminErr] = useState('');
  const [dupBusyId, setDupBusyId] = useState(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getReportDetail(reportId);
      setData(res);
      setStatusInput(res.report.status);
      setSeverityInput(res.report.severity);
      setAdminNotes(res.report.adminNotes || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [reportId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleStatusSave = async (e) => {
    e.preventDefault();
    setAdminMsg('');
    setAdminErr('');
    setSavingStatus(true);
    try {
      await api.updateReportStatus(reportId, {
        status: statusInput,
        severity: severityInput,
        adminNotes,
      });
      setAdminMsg('Status and administrative review saved.');
      await loadDetail();
    } catch (err) {
      setAdminErr(err.message);
    } finally {
      setSavingStatus(false);
    }
  };

  const handleDuplicateDecision = async (targetReportId, decision) => {
    setDupBusyId(targetReportId);
    setAdminErr('');
    try {
      await api.reviewDuplicate(reportId, targetReportId, decision);
      await loadDetail();
    } catch (err) {
      setAdminErr(err.message);
    } finally {
      setDupBusyId(null);
    }
  };

  if (loading) return <LoadingSpinner label="Loading civic report details..." />;
  if (error) {
    return (
      <div className="space-y-4">
        <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-blue-400 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">
          {error}
        </div>
      </div>
    );
  }

  const { report, groupReports, resolutionEvidence, auditLogs } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={isAdmin ? '/admin' : '/dashboard'}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {isAdmin ? 'Admin Console' : 'Dashboard'}
        </Link>
        <span className="font-mono text-xs text-cyan-400">{report.reportId}</span>
      </div>

      {/* Main Header Card */}
      <div className="civic-card p-6">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={report.status} />
              <SeverityBadge severity={report.severity} />
              <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
                {report.category}
              </span>
              {report.isDemo && (
                <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] text-cyan-300">
                  Fictional Demo Report
                </span>
              )}
            </div>

            <h1 className="text-2xl font-bold text-white">{report.title}</h1>
            <p className="text-sm leading-relaxed text-slate-300">{report.description}</p>

            <div className="grid gap-3 pt-2 text-xs text-slate-400 sm:grid-cols-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-cyan-400 shrink-0" />
                <span className="truncate">
                  {report.address || `${report.latitude}, ${report.longitude}`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-blue-400 shrink-0" />
                <span className="truncate">{report.reporterName || 'Citizen Reporter'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                <span>{formatDateTime(report.createdAt)}</span>
              </div>
            </div>

            {report.adminNotes && (
              <div className="rounded-lg border border-blue-500/25 bg-blue-950/20 p-3 text-xs text-slate-300">
                <strong className="text-blue-300">Administrator Notes:</strong> {report.adminNotes}
              </div>
            )}
          </div>

          <div className="lg:col-span-4">
            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
              {report.imageUrl ? (
                <img
                  src={resolveMediaUrl(report.imageUrl)}
                  alt={report.title}
                  className="h-56 w-full object-cover"
                />
              ) : (
                <div className="flex h-56 items-center justify-center text-xs text-slate-400">
                  No photo submitted
                </div>
              )}
            </div>
            <p className="mt-2 font-mono text-[11px] text-slate-400 text-center">
              Coords: {report.latitude}, {report.longitude} ({report.area})
            </p>
          </div>
        </div>
      </div>

      {/* Admin Controls */}
      {isAdmin && (
        <form onSubmit={handleStatusSave} className="civic-card border-purple-500/30 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Shield className="h-4 w-4 text-purple-400" aria-hidden="true" />
            Administrator Triage & Status Control
          </div>

          {adminErr && (
            <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {adminErr}
            </div>
          )}
          {adminMsg && (
            <div role="status" aria-live="polite" className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              {adminMsg}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="admin-status" className="mb-1 block text-xs text-slate-400">Workflow Status</label>
              <select
                id="admin-status"
                value={statusInput}
                onChange={(e) => setStatusInput(e.target.value)}
                className="civic-input"
              >
                {ISSUE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="admin-severity" className="mb-1 block text-xs text-slate-400">Reviewed Severity</label>
              <select
                id="admin-severity"
                value={severityInput}
                onChange={(e) => setSeverityInput(e.target.value)}
                className="civic-input"
              >
                {ISSUE_SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="admin-notes" className="mb-1 block text-xs text-slate-400">Admin Note / Dispatch Ref</label>
              <input
                id="admin-notes"
                type="text"
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Work order or rejection reason..."
                className="civic-input"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-slate-400">
              Note: Marking &ldquo;Resolved&rdquo; requires human-verified Before/After evidence below.
            </p>
            <button type="submit" disabled={savingStatus} className="civic-btn-primary">
              {savingStatus ? 'Saving...' : 'Update Status & Recalculate Priority'}
            </button>
          </div>
        </form>
      )}

      {/* AI Analysis & Priority */}
      <AIAnalysisCard analysis={report.aiAnalysis} />

      <div className="grid gap-6 lg:grid-cols-2">
        <PriorityBreakdown
          priority={report.priorityBreakdown}
          priorityScore={report.priorityScore}
          priorityLevel={report.priorityLevel}
        />
        <DuplicateAlertPanel
          potentialDuplicates={report.potentialDuplicates}
          duplicateGroupId={report.duplicateGroupId}
          groupReports={groupReports}
          isAdmin={isAdmin}
          onReviewDecision={handleDuplicateDecision}
          busyId={dupBusyId}
        />
      </div>

      {/* Resolution Verification */}
      <ResolutionVerificationPanel
        report={report}
        evidenceList={resolutionEvidence}
        isAdmin={isAdmin}
        onUpdated={loadDetail}
      />

      {/* Admin Audit Logs for Report */}
      {isAdmin && auditLogs && auditLogs.length > 0 && (
        <div className="civic-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <History className="h-4 w-4 text-slate-400" />
            Report Audit Trail
          </div>
          <div className="space-y-2">
            {auditLogs.map((log) => (
              <div
                key={log.logId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#071022] px-3.5 py-2 text-xs"
              >
                <div>
                  <span className="font-mono font-semibold text-cyan-400">{log.action}</span>
                  <span className="mx-2 text-slate-600">•</span>
                  <span className="text-slate-300">{log.details}</span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {log.adminName} — {formatDateTime(log.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
