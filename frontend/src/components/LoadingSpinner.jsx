import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading data...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 py-14 text-slate-300"
    >
      <Loader2 className="h-7 w-7 animate-spin text-blue-400" aria-hidden="true" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
