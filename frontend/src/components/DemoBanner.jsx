import { Info, Sparkles, Database } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';

export function DemoBanner() {
  const { systemMode } = useAuth();
  if (!systemMode) return null;

  const isDemo = systemMode.isDemoMode;
  const isFallbackAI = systemMode.aiMode !== 'gemini';

  if (!isDemo && !isFallbackAI) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-500/20 bg-[#081329]/95 px-4 py-2 text-xs text-slate-300">
      <div className="flex items-center gap-2">
        <Info className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
        <span>
          {isDemo ? (
            <>
              <strong className="text-cyan-300">Demo Mode Active:</strong> Showing fictional CivicGrid Demo City reports & coordinates.
            </>
          ) : (
            <>
              <strong className="text-emerald-300">Firestore Connected:</strong> Live database mode active.
            </>
          )}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900/70 px-2 py-0.5 text-[11px] text-slate-300">
          <Database className="h-3 w-3 text-blue-400" />
          {isDemo ? 'Local Demo Store' : 'Cloud Firestore'}
        </span>
        <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900/70 px-2 py-0.5 text-[11px] text-slate-300">
          <Sparkles className="h-3 w-3 text-amber-400" />
          {isFallbackAI ? 'Deterministic AI Fallback' : `Gemini (${systemMode.geminiModel || 'Vision'})`}
        </span>
      </div>
    </div>
  );
}
