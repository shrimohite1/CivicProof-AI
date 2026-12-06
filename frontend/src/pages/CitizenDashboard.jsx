import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  Clock,
  CheckCircle2,
  FileText,
  ArrowRight,
  MapPin,
  GitMerge,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useReports } from '../hooks/useReports.js';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { StatusBadge, SeverityBadge } from '../components/StatusBadge.jsx';
import { formatDate, resolveMediaUrl } from '../utils/formatters.js';

export function CitizenDashboard() {
  const { user } = useAuth();
  const [scope, setScope] = useState('mine'); // 'mine' | 'all'
  const { reports, loading, error, refetch } = useReports(
    scope === 'mine' ? { mine: 'true' } : {}
  );

  const handleScopeChange = (nextScope) => {
    setScope(nextScope);
    refetch(nextScope === 'mine' ? { mine: 'true' } : {});
  };

  const totalCount = reports.length;
  const resolvedCount = reports.filter((r) => r.status === 'Resolved').length;
  const pendingCount = reports.filter(
    (r) => r.status !== 'Resolved' && r.status !== 'Rejected'
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Citizen Dashboard</h1>
          <p className="mt-1 text-sm text-slate-400">
            Welcome back, <span className="text-slate-200 font-medium">{user?.name}</span>. Track
            complaint triage, duplicate clusters, and verified repairs.
          </p>
        </div>

        <Link to="/report" className="civic-btn-primary shadow-glow">
          <PlusCircle className="h-4 w-4" />
          Report New Issue
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="civic-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">
              {scope === 'mine' ? 'My Submitted Reports' : 'Total Community Reports'}
            </span>
            <FileText className="h-4 w-4 text-blue-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-white">{totalCount}</p>
        </div>

        <div className="civic-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Pending / Active Triage</span>
            <Clock className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-amber-300">{pendingCount}</p>
        </div>

        <div className="civic-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Verified Resolved</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-emerald-400">{resolvedCount}</p>
        </div>
      </div>

      {/* Scope Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Report scope filter" className="inline-flex rounded-lg border border-slate-800 bg-[#071022] p-1">
          <button
            type="button"
            aria-pressed={scope === 'mine'}
            onClick={() => handleScopeChange('mine')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
              scope === 'mine'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            My Reports
          </button>
          <button
            type="button"
            aria-pressed={scope === 'all'}
            onClick={() => handleScopeChange('all')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
              scope === 'all'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All CivicGrid Reports
          </button>
        </div>

        <Link to="/map" className="text-xs font-medium text-cyan-400 hover:underline">
          View all issues on Map &rarr;
        </Link>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading civic complaints..." />
      ) : reports.length === 0 ? (
        <EmptyState
          title="No reports submitted yet"
          description="Submit your first civic complaint with a photo and map pin to see AI triage and duplicate detection in action."
          action={
            <Link to="/report" className="civic-btn-primary">
              <PlusCircle className="h-4 w-4" />
              Report Issue
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <div
              key={report.reportId}
              className="civic-card flex flex-col gap-4 p-4 transition hover:border-blue-500/40 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-4 min-w-0">
                {report.imageUrl ? (
                  <img
                    src={resolveMediaUrl(report.imageUrl)}
                    alt={report.title}
                    loading="lazy"
                    className="h-16 w-24 shrink-0 rounded-lg border border-slate-800 object-cover bg-slate-900"
                  />
                ) : (
                  <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-[10px] text-slate-400">
                    No Image
                  </div>
                )}

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] text-cyan-400">{report.reportId}</span>
                    <StatusBadge status={report.status} />
                    <SeverityBadge severity={report.severity} />
                    {report.duplicateGroupId && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] text-cyan-300">
                        <GitMerge className="h-2.5 w-2.5" aria-hidden="true" />
                        Grouped
                      </span>
                    )}
                  </div>
                  <Link
                    to={`/reports/${report.reportId}`}
                    className="block truncate text-sm font-semibold text-white hover:text-blue-300"
                  >
                    {report.title}
                  </Link>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span>{report.category}</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-slate-400" aria-hidden="true" />
                      {report.area || report.address || `${report.latitude}, ${report.longitude}`}
                    </span>
                    <span>{formatDate(report.createdAt)}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-slate-800/80 pt-3 sm:border-t-0 sm:pt-0 shrink-0">
                <div className="text-left sm:text-right">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">
                    Priority Score
                  </span>
                  <p className="font-mono text-base font-bold text-white">
                    {report.priorityScore}
                    <span className="text-xs font-normal text-slate-400">/100</span>
                  </p>
                </div>

                <Link
                  to={`/reports/${report.reportId}`}
                  className="civic-btn-secondary py-2 px-3 text-xs"
                >
                  Inspect
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
