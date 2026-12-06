import { GitMerge, AlertTriangle, Check, X, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

export function DuplicateAlertPanel({
  potentialDuplicates = [],
  duplicateGroupId = null,
  groupReports = [],
  isAdmin = false,
  onReviewDecision = null,
  busyId = null,
}) {
  const activeCandidates = potentialDuplicates.filter(
    (d) => d.reviewStatus !== 'Dismissed'
  );

  if (!duplicateGroupId && activeCandidates.length === 0 && groupReports.length === 0) {
    return (
      <div className="civic-card p-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
            <GitMerge className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Duplicate Detection Engine</h3>
            <p className="text-xs text-slate-400">
              No overlapping nearby complaints detected across location, category, text, or image features.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="civic-card overflow-hidden border-amber-500/30">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-amber-950/20 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
            <GitMerge className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Duplicate Detection & Clustering</h3>
            <p className="text-[11px] text-slate-400">
              Uncertain matches are never auto-merged; administrator review required.
            </p>
          </div>
        </div>
        {duplicateGroupId && (
          <span className="rounded-full border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-xs text-cyan-300">
            Group: {duplicateGroupId}
          </span>
        )}
      </div>

      <div className="space-y-3 p-5">
        {groupReports.length > 0 && (
          <div className="rounded-lg border border-cyan-500/30 bg-cyan-950/15 p-3.5">
            <p className="text-xs font-semibold text-cyan-300">
              Confirmed Grouped Reports ({groupReports.length + 1} total in cluster)
            </p>
            <div className="mt-2 space-y-1.5">
              {groupReports.map((gr) => (
                <Link
                  key={gr.reportId}
                  to={`/reports/${gr.reportId}`}
                  className="flex items-center justify-between rounded-md border border-slate-800 bg-[#071022] px-3 py-2 text-xs hover:border-cyan-500/40"
                >
                  <span className="font-medium text-slate-200">{gr.title}</span>
                  <span className="font-mono text-cyan-400">{gr.reportId}</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {activeCandidates.map((cand) => (
          <div
            key={cand.targetReportId}
            className="rounded-lg border border-slate-800 bg-[#071022] p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  <Link
                    to={`/reports/${cand.targetReportId}`}
                    className="text-sm font-semibold text-blue-300 hover:underline"
                  >
                    {cand.targetTitle}
                  </Link>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                  <span className="font-mono text-slate-300">{cand.targetReportId}</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-cyan-400" />
                    {cand.distanceMeters}m away
                  </span>
                  <span>Status: {cand.targetStatus}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-amber-300">
                  {Math.round(cand.overallScore * 100)}% Match ({cand.matchConfidence})
                </span>
                <span className="rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                  {cand.reviewStatus}
                </span>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
              <div className="rounded border border-slate-800/80 bg-slate-900/50 px-2.5 py-1.5">
                <span className="text-slate-400">Location</span>
                <p className="font-mono font-semibold text-slate-200">{Math.round(cand.locationScore * 100)}%</p>
              </div>
              <div className="rounded border border-slate-800/80 bg-slate-900/50 px-2.5 py-1.5">
                <span className="text-slate-400">Category</span>
                <p className="font-mono font-semibold text-slate-200">{Math.round(cand.categoryScore * 100)}%</p>
              </div>
              <div className="rounded border border-slate-800/80 bg-slate-900/50 px-2.5 py-1.5">
                <span className="text-slate-400">Text Overlap</span>
                <p className="font-mono font-semibold text-slate-200">{Math.round(cand.textScore * 100)}%</p>
              </div>
              <div className="rounded border border-slate-800/80 bg-slate-900/50 px-2.5 py-1.5">
                <span className="text-slate-400">Image Features</span>
                <p className="font-mono font-semibold text-slate-200">{Math.round(cand.imageScore * 100)}%</p>
              </div>
            </div>

            {cand.aiAssessment?.reasoning && (
              <p className="mt-2.5 text-xs text-slate-400">
                <strong className="text-slate-300">Similarity Note:</strong> {cand.aiAssessment.reasoning}
              </p>
            )}

            {isAdmin && cand.reviewStatus === 'Pending Admin Review' && onReviewDecision && (
              <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-800 pt-3">
                <button
                  type="button"
                  disabled={busyId === cand.targetReportId}
                  onClick={() => onReviewDecision(cand.targetReportId, 'confirm')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" />
                  Confirm & Group Duplicate
                </button>
                <button
                  type="button"
                  disabled={busyId === cand.targetReportId}
                  onClick={() => onReviewDecision(cand.targetReportId, 'dismiss')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700 disabled:opacity-50"
                >
                  <X className="h-3.5 w-3.5" />
                  Dismiss Match
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
