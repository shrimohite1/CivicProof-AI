import { Sparkles, ShieldAlert, CheckCircle2, Eye, Cpu } from 'lucide-react';
import { SeverityBadge } from './StatusBadge.jsx';

export function AIAnalysisCard({ analysis }) {
  if (!analysis) return null;

  const confidencePct = Math.round((Number(analysis.confidenceScore) || 0) * 100);

  return (
    <div className="civic-card overflow-hidden border-blue-500/30">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-gradient-to-r from-blue-950/70 to-slate-900/70 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">AI Issue Analysis (Automated Estimate)</h3>
            <p className="text-[11px] text-slate-400">
              Source: <span className="text-cyan-300">{analysis.analysisSource || 'AI Triage Engine'}</span>
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
            analysis.isFallback
              ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
          }`}
        >
          <Cpu className="h-3 w-3" />
          {analysis.isFallback ? 'Fallback Estimate' : 'Gemini Vision/Text'}
        </span>
      </div>

      <div className="space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-800 bg-[#071022] p-3.5">
            <span className="text-[11px] uppercase tracking-wider text-slate-400">Detected Issue</span>
            <p className="mt-1 text-sm font-semibold text-slate-100">{analysis.detectedIssue}</p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#071022] p-3.5">
            <span className="text-[11px] uppercase tracking-wider text-slate-400">Suggested Category</span>
            <p className="mt-1 text-sm font-semibold text-blue-300">{analysis.suggestedCategory}</p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#071022] p-3.5">
            <span className="text-[11px] uppercase tracking-wider text-slate-400">Estimated Severity</span>
            <div className="mt-1.5">
              <SeverityBadge severity={analysis.estimatedSeverity} />
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#071022] p-3.5">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400">
              <span>Confidence Estimate</span>
              <span className="font-mono font-semibold text-cyan-300">{confidencePct}%</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all"
                style={{ width: `${confidencePct}%` }}
              />
            </div>
          </div>
        </div>

        {analysis.summary && (
          <div className="rounded-lg border border-slate-800/80 bg-slate-900/40 p-3.5">
            <span className="text-xs font-semibold text-slate-300">Concise AI Explanation</span>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">{analysis.summary}</p>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-800/80 bg-slate-900/40 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              <Eye className="h-3.5 w-3.5 text-cyan-400" />
              Visual Evidence Notes
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{analysis.visualEvidence}</p>
          </div>

          <div className="rounded-lg border border-slate-800/80 bg-slate-900/40 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              Recommended Next Action
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{analysis.recommendedNextAction}</p>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-[11px] text-amber-200/90">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>
            {analysis.disclaimer ||
              'AI analysis values are automated estimates only and require human municipal review.'}
          </span>
        </div>
      </div>
    </div>
  );
}
