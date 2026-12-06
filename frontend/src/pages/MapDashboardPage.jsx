import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Filter, ArrowRight, Info } from 'lucide-react';
import { useReports } from '../hooks/useReports.js';
import { ISSUE_CATEGORIES, ISSUE_STATUSES, CATEGORY_COLORS } from '../utils/constants.js';
import { LeafletMap } from '../components/LeafletMap.jsx';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { StatusBadge, SeverityBadge } from '../components/StatusBadge.jsx';
import { resolveMediaUrl } from '../utils/formatters.js';

export function MapDashboardPage() {
  const { reports, loading, error } = useReports();
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedReport, setSelectedReport] = useState(null);

  const filteredReports = reports.filter((r) => {
    if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
    if (statusFilter !== 'All' && r.status !== statusFilter) return false;
    return true;
  });

  const activeSelection =
    selectedReport && filteredReports.find((r) => r.reportId === selectedReport.reportId)
      ? selectedReport
      : filteredReports[0] || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Geospatial Issue Map</h1>
          <p className="mt-1 text-sm text-slate-400">
            Interactive OpenStreetMap view of civic complaints, severity levels, and category clusters.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs text-cyan-300">
          <Info className="h-3.5 w-3.5" />
          Fictional Demo Coordinates (CivicGrid City)
        </span>
      </div>

      {/* Filters & Category Legend */}
      <div className="civic-card p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
            <Filter className="h-4 w-4 text-blue-400" aria-hidden="true" />
            Filters:
          </div>

          <div>
            <label htmlFor="map-category-filter" className="sr-only">Filter by issue category</label>
            <select
              id="map-category-filter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="civic-input w-auto py-1.5 text-xs"
            >
              <option value="All">All Categories</option>
              {ISSUE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="map-status-filter" className="sr-only">Filter by issue status</label>
            <select
              id="map-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="civic-input w-auto py-1.5 text-xs"
            >
              <option value="All">All Statuses</option>
              {ISSUE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <span className="ml-auto font-mono text-xs text-slate-400">
            Showing {filteredReports.length} of {reports.length} issues
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 border-t border-slate-800/80 pt-3 text-[11px] text-slate-400">
          {ISSUE_CATEGORIES.map((cat) => (
            <div key={cat} className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: CATEGORY_COLORS[cat] }}
              />
              <span>{cat}</span>
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading geospatial markers..." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <LeafletMap
              mode="view"
              reports={filteredReports}
              selectedReportId={activeSelection?.reportId}
              onSelectReport={(rep) => setSelectedReport(rep)}
              heightClass="h-[520px]"
            />
          </div>

          <div className="lg:col-span-4 space-y-4">
            {activeSelection ? (
              <div className="civic-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-cyan-400">
                    {activeSelection.reportId}
                  </span>
                  <StatusBadge status={activeSelection.status} />
                </div>

                {activeSelection.imageUrl && (
                  <img
                    src={resolveMediaUrl(activeSelection.imageUrl)}
                    alt={activeSelection.title}
                    className="h-40 w-full rounded-lg border border-slate-800 object-cover bg-slate-950"
                  />
                )}

                <div>
                  <h2 className="text-base font-bold text-white">{activeSelection.title}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    {activeSelection.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <SeverityBadge severity={activeSelection.severity} />
                  <span className="rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                    {activeSelection.category}
                  </span>
                  <span className="font-mono text-xs font-semibold text-white ml-auto">
                    Priority: {activeSelection.priorityScore}/100
                  </span>
                </div>

                <div className="rounded-lg border border-slate-800 bg-[#071022] p-3 text-xs text-slate-400">
                  <div className="flex items-center gap-1.5 text-slate-300 font-medium">
                    <MapPin className="h-3.5 w-3.5 text-cyan-400" />
                    {activeSelection.area}
                  </div>
                  <p className="mt-1 font-mono text-[11px]">
                    {activeSelection.latitude}, {activeSelection.longitude}
                  </p>
                </div>

                <Link
                  to={`/reports/${activeSelection.reportId}`}
                  className="civic-btn-primary w-full"
                >
                  Open Full Case & Verification
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              <div className="civic-card p-6 text-center text-sm text-slate-400">
                No markers match the current filter selection.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
