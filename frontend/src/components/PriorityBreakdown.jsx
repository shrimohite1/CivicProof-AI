import { Gauge, AlertCircle } from 'lucide-react';
import { SeverityBadge } from './StatusBadge.jsx';

export function PriorityBreakdown({ priority, priorityScore, priorityLevel }) {
  const score = priority?.priorityScore ?? priorityScore ?? 0;
  const level = priority?.priorityLevel ?? priorityLevel ?? 'Medium';
  const reasons = priority?.reasons || [];

  const barColor =
    score >= 75
      ? 'from-rose-500 to-orange-500'
      : score >= 55
      ? 'from-orange-500 to-amber-400'
      : score >= 35
      ? 'from-amber-400 to-blue-400'
      : 'from-emerald-500 to-cyan-400';

  return (
    <div className="civic-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400">
            <Gauge className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Smart Priority Score</h3>
            <p className="text-[11px] text-slate-400">Transparent multi-factor triage breakdown</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="font-mono text-2xl font-bold text-white">{score}</span>
          <span className="text-xs text-slate-400">/ 100</span>
          <SeverityBadge severity={level} />
        </div>
      </div>

      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${barColor} transition-all duration-500`}
          style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
        />
      </div>

      {reasons.length > 0 && (
        <div className="mt-4 space-y-2.5">
          {reasons.map((item, idx) => (
            <div
              key={idx}
              className="flex flex-col gap-1 rounded-lg border border-slate-800/80 bg-[#071022] px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-slate-200">{item.factor}</p>
                <p className="text-[11px] text-slate-400">{item.detail}</p>
              </div>
              <span className="font-mono text-xs font-semibold text-cyan-300 shrink-0">
                +{item.points} / {item.maxPoints} pts
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-start gap-2 rounded-lg border border-slate-700/70 bg-slate-900/60 px-3 py-2 text-[11px] text-slate-400">
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span>
          {priority?.disclaimer ||
            'Automated triage priority score for operational ordering only; does not represent an official government assessment.'}
        </span>
      </div>
    </div>
  );
}
