import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  Search,
  CheckCircle2,
  XCircle,
  GitMerge,
  RefreshCw,
  ArrowRight,
  History,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { ISSUE_CATEGORIES, ISSUE_STATUSES } from '../utils/constants.js';
import { formatDateTime } from '../utils/formatters.js';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { StatusBadge, SeverityBadge } from '../components/StatusBadge.jsx';

export function AdminDashboardPage() {
  const { systemMode } = useAuth();
  const [reports, setReports] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [onlyDupes, setOnlyDupes] = useState(false);
  const [tab, setTab] = useState('reports'); // 'reports' | 'logs'
  const [busyId, setBusyId] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [repRes, logRes] = await Promise.all([api.getReports(), api.getAuditLogs()]);
      setReports(repRes.reports || []);
      setAuditLogs(logRes.auditLogs || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleQuickAction = async (reportId, status) => {
    setBusyId(reportId);
    setActionMsg('');
    setError('');
    try {
      await api.updateReportStatus(reportId, { status });
      setActionMsg(`Report ${reportId} updated to "${status}".`);
      await fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleResetDemo = async () => {
    setError('');
    setActionMsg('');
    try {
      await api.resetDemoData();
      setActionMsg('Demo store reset to original 14 fictional civic reports.');
      await fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  // KPI computations
  const total = reports.length;
  const openCount = reports.filter((r) =>
    ['Submitted', 'Under Review', 'Approved', 'In Progress'].includes(r.status)
  ).length;
  const underReviewCount = reports.filter((r) => r.status === 'Under Review').length;
  const resolvedCount = reports.filter((r) => r.status === 'Resolved').length;
  const highPriorityCount = reports.filter(
    (r) => r.priorityScore >= 65 && r.status !== 'Resolved'
  ).length;
  const awaitingVerifCount = reports.filter((r) => r.status === 'Awaiting Verification').length;

  const filtered = reports
    .filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
      if (onlyDupes) {
        const hasPendingDupe = (r.potentialDuplicates || []).some(
          (d) => d.reviewStatus === 'Pending Admin Review'
        );
        if (!hasPendingDupe && !r.duplicateGroupId) return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          r.title.toLowerCase().includes(q) ||
          r.reportId.toLowerCase().includes(q) ||
          (r.area || '').toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => b.priorityScore - a.priorityScore);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-purple-400" />
            <h1 className="text-2xl font-bold text-white">Administrator Operations Console</h1>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Review AI triage estimates, resolve duplicate clusters, manage statuses, and verify
            before/after repair evidence.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {systemMode?.isDemoMode && (
            <button type="button" onClick={handleResetDemo} className="civic-btn-secondary text-xs">
              <RefreshCw className="h-3.5 w-3.5" />
              Reset Demo Dataset
            </button>
          )}
        </div>
      </div>

      {/* Admin 6 KPI Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-6">
        <div className="civic-card p-4">
          <span className="text-[11px] text-slate-400">Total Issues</span>
          <p className="mt-1 font-mono text-2xl font-bold text-white">{total}</p>
        </div>
        <div className="civic-card p-4">
          <span className="text-[11px] text-slate-400">Open Queue</span>
          <p className="mt-1 font-mono text-2xl font-bold text-blue-400">{openCount}</p>
        </div>
        <div className="civic-card p-4">
          <span className="text-[11px] text-slate-400">Under Review</span>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-300">{underReviewCount}</p>
        </div>
        <div className="civic-card p-4">
          <span className="text-[11px] text-slate-400">High Priority (&ge;65)</span>
          <p className="mt-1 font-mono text-2xl font-bold text-orange-400">{highPriorityCount}</p>
        </div>
        <div className="civic-card p-4">
          <span className="text-[11px] text-slate-400">Awaiting Verification</span>
          <p className="mt-1 font-mono text-2xl font-bold text-purple-300">{awaitingVerifCount}</p>
        </div>
        <div className="civic-card p-4">
          <span className="text-[11px] text-slate-400">Verified Resolved</span>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-400">{resolvedCount}</p>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
          {error}
        </div>
      )}
      {actionMsg && (
        <div role="status" aria-live="polite" className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
          {actionMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-800 bg-[#071022] p-1">
          <button
            type="button"
            onClick={() => setTab('reports')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold ${
              tab === 'reports' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Triage & Verification Queue ({filtered.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('logs')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold ${
              tab === 'logs' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Audit Logs ({auditLogs.length})
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading administrative queue..." />
      ) : tab === 'logs' ? (
        <div className="civic-card divide-y divide-slate-800">
          {auditLogs.map((log) => (
            <div key={log.logId} className="flex flex-wrap items-center justify-between gap-2 p-4 text-xs">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-cyan-400">{log.action}</span>
                  <Link
                    to={`/reports/${log.reportId}`}
                    className="font-mono text-blue-400 hover:underline"
                  >
                    {log.reportId}
                  </Link>
                </div>
                <p className="text-slate-300">{log.details}</p>
              </div>
              <span className="text-[11px] text-slate-400">
                {log.adminName} • {formatDateTime(log.timestamp)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Filter Bar */}
          <div className="civic-card flex flex-wrap items-center gap-3 p-4">
            <div className="relative flex-1 min-w-[200px]">
              <label htmlFor="admin-search" className="sr-only">Search reports by ID, title, or area</label>
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="admin-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, title, or area..."
                className="civic-input pl-9 py-2 text-xs"
              />
            </div>

            <div>
              <label htmlFor="admin-status-filter" className="sr-only">Filter by workflow status</label>
              <select
                id="admin-status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="civic-input w-auto py-2 text-xs"
              >
                <option value="All">All Statuses</option>
                {ISSUE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="admin-category-filter" className="sr-only">Filter by category</label>
              <select
                id="admin-category-filter"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="civic-input w-auto py-2 text-xs"
              >
                <option value="All">All Categories</option>
                {ISSUE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <label htmlFor="admin-duplicates-only" className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                id="admin-duplicates-only"
                type="checkbox"
                checked={onlyDupes}
                onChange={(e) => setOnlyDupes(e.target.checked)}
                className="rounded border-slate-600 bg-slate-800 text-blue-600"
              />
              Duplicates Only
            </label>
          </div>

          {/* Admin Table/Cards */}
          <div className="space-y-3">
            {filtered.map((r) => {
              const pendingDupes = (r.potentialDuplicates || []).filter(
                (d) => d.reviewStatus === 'Pending Admin Review'
              ).length;

              return (
                <div
                  key={r.reportId}
                  className="civic-card flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-cyan-400">
                        {r.reportId}
                      </span>
                      <StatusBadge status={r.status} />
                      <SeverityBadge severity={r.severity} />
                      <span className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-white">
                        Priority: {r.priorityScore}/100
                      </span>
                      {pendingDupes > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                          <GitMerge className="h-3 w-3" />
                          {pendingDupes} Duplicate Suggestion{pendingDupes > 1 ? 's' : ''}
                        </span>
                      )}
                      {r.duplicateGroupId && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] text-cyan-300">
                          {r.duplicateGroupId}
                        </span>
                      )}
                    </div>

                    <Link
                      to={`/reports/${r.reportId}`}
                      className="block text-sm font-semibold text-white hover:text-blue-300"
                    >
                      {r.title}
                    </Link>

                    <p className="text-xs text-slate-400">
                      {r.category} • {r.area} • AI Confidence:{' '}
                      {Math.round((r.aiAnalysis?.confidenceScore || 0) * 100)}%
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {r.status === 'Submitted' && (
                      <button
                        type="button"
                        disabled={busyId === r.reportId}
                        onClick={() => handleQuickAction(r.reportId, 'Approved')}
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/25"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </button>
                    )}

                    {['Submitted', 'Under Review', 'Approved'].includes(r.status) && (
                      <button
                        type="button"
                        disabled={busyId === r.reportId}
                        onClick={() => handleQuickAction(r.reportId, 'In Progress')}
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-500/40 bg-blue-500/15 px-3 py-1.5 text-xs font-semibold text-blue-300 hover:bg-blue-500/25"
                      >
                        Dispatch Crew
                      </button>
                    )}

                    {r.status !== 'Resolved' && r.status !== 'Rejected' && (
                      <button
                        type="button"
                        disabled={busyId === r.reportId}
                        onClick={() => handleQuickAction(r.reportId, 'Rejected')}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    )}

                    <Link
                      to={`/reports/${r.reportId}`}
                      className="civic-btn-primary py-1.5 px-3 text-xs"
                    >
                      Review / Verify
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
