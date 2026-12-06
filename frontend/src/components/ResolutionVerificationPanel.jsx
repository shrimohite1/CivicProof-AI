import { useState } from 'react';
import { CheckCircle2, ShieldCheck, Upload, AlertTriangle, Sparkles } from 'lucide-react';
import { resolveMediaUrl, formatDateTime } from '../utils/formatters.js';
import { api } from '../services/api.js';

export function ResolutionVerificationPanel({
  report,
  evidenceList = [],
  isAdmin = false,
  onUpdated = () => {},
}) {
  const [beforeFile, setBeforeFile] = useState(null);
  const [afterFile, setAfterFile] = useState(null);
  const [notes, setNotes] = useState('');
  const [humanVerified, setHumanVerified] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [verifyingId, setVerifyingId] = useState(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleUpload = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (!afterFile) {
      setError('Please select an "After Repair" image.');
      return;
    }
    if (notes.trim().length < 10) {
      setError('Please enter at least 10 characters of crew resolution notes.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      if (beforeFile) fd.append('beforeImage', beforeFile);
      fd.append('afterImage', afterFile);
      fd.append('notes', notes.trim());
      fd.append('humanVerified', String(humanVerified));

      const res = await api.submitResolutionEvidence(report.reportId, fd);
      setSuccessMsg(
        res.evidence.humanVerified
          ? 'Evidence uploaded, AI compared, and human verification confirmed -> Report marked Resolved.'
          : 'Evidence uploaded & AI compared. Report set to "Awaiting Verification" until human admin confirms.'
      );
      setBeforeFile(null);
      setAfterFile(null);
      setNotes('');
      setHumanVerified(false);
      onUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmExisting = async (evidenceId) => {
    setVerifyingId(evidenceId);
    setError('');
    try {
      await api.confirmHumanVerification(evidenceId, report.reportId);
      setSuccessMsg('Human verification recorded. Report status updated to Resolved.');
      onUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setVerifyingId(null);
    }
  };

  return (
    <div className="civic-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/60 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Resolution Evidence & Verification</h3>
            <p className="text-[11px] text-slate-400">
              Side-by-side Before/After verification. Human administrator confirmation is mandatory.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-5 p-5">
        {evidenceList.length > 0 ? (
          evidenceList.map((ev) => (
            <div
              key={ev.evidenceId}
              className="space-y-4 rounded-xl border border-slate-800 bg-[#071022] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs text-slate-400">{ev.evidenceId}</span>
                {ev.humanVerified ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-0.5 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Human Verified by {ev.verifiedByName || 'Admin'} ({formatDateTime(ev.verifiedAt)})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-0.5 text-xs font-semibold text-amber-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Awaiting Human Verification
                  </span>
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Before Repair
                  </span>
                  <div className="overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
                    {ev.beforeImageUrl ? (
                      <img
                        src={resolveMediaUrl(ev.beforeImageUrl)}
                        alt="Before repair"
                        className="h-52 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-52 items-center justify-center text-xs text-slate-400">
                        No before image provided
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                    After Repair
                  </span>
                  <div className="overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
                    <img
                      src={resolveMediaUrl(ev.afterImageUrl)}
                      alt="After repair"
                      className="h-52 w-full object-cover"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-3">
                <span className="text-xs font-semibold text-slate-300">Resolution Notes</span>
                <p className="mt-1 text-sm text-slate-300">{ev.notes}</p>
              </div>

              {ev.aiComparison && (
                <div className="rounded-lg border border-blue-500/25 bg-blue-950/20 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      AI Evidence Comparison Estimate ({ev.aiComparison.analysisSource})
                    </span>
                    <span className="font-mono text-xs text-cyan-300">
                      Consistency: {Math.round((ev.aiComparison.consistencyScore || 0) * 100)}% (
                      {ev.aiComparison.appearsConsistent ? 'Appears Consistent' : 'Needs Closer Check'})
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300">{ev.aiComparison.observedChanges}</p>
                  {ev.aiComparison.concerns && (
                    <p className="mt-1 text-[11px] text-amber-300/90">
                      Review Note: {ev.aiComparison.concerns}
                    </p>
                  )}
                </div>
              )}

              {isAdmin && !ev.humanVerified && (
                <div className="flex items-center justify-end border-t border-slate-800 pt-3">
                  <button
                    type="button"
                    disabled={verifyingId === ev.evidenceId}
                    onClick={() => handleConfirmExisting(ev.evidenceId)}
                    className="civic-btn-primary bg-emerald-600 hover:bg-emerald-500"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {verifyingId === ev.evidenceId
                      ? 'Confirming...'
                      : 'Confirm Human Verification & Mark Resolved'}
                  </button>
                </div>
              )}
            </div>
          ))
        ) : (
          <p className="text-sm text-slate-400">
            No resolution evidence has been uploaded for this report yet.
          </p>
        )}

        {isAdmin && (
          <form
            onSubmit={handleUpload}
            className="space-y-4 rounded-xl border border-dashed border-slate-700 bg-[#071022]/80 p-4"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <Upload className="h-4 w-4 text-blue-400" />
              Upload Before & After Resolution Evidence
            </div>

            {error && (
              <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}
            {successMsg && (
              <div role="status" aria-live="polite" className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                {successMsg}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="res-before-image" className="mb-1 block text-xs font-medium text-slate-300">
                  Before Image (Optional — defaults to original report photo)
                </label>
                <input
                  id="res-before-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setBeforeFile(e.target.files?.[0] || null)}
                  className="civic-input py-2 text-xs file:mr-3 file:rounded file:border-0 file:bg-slate-800 file:px-2.5 file:py-1 file:text-xs file:text-slate-200"
                />
              </div>

              <div>
                <label htmlFor="res-after-image" className="mb-1 block text-xs font-medium text-slate-300">
                  After Repair Image <span className="text-rose-400">*</span>
                </label>
                <input
                  id="res-after-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setAfterFile(e.target.files?.[0] || null)}
                  className="civic-input py-2 text-xs file:mr-3 file:rounded file:border-0 file:bg-blue-600/20 file:px-2.5 file:py-1 file:text-xs file:text-blue-300"
                />
              </div>
            </div>

            <div>
              <label htmlFor="res-notes" className="mb-1 block text-xs font-medium text-slate-300">
                Resolution & Inspection Notes <span className="text-rose-400">*</span>
              </label>
              <textarea
                id="res-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Describe repair work completed, materials used, and field inspection check..."
                className="civic-input"
              />
            </div>

            <label htmlFor="res-human-verified" className="flex items-start gap-2.5 rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-300">
              <input
                id="res-human-verified"
                type="checkbox"
                checked={humanVerified}
                onChange={(e) => setHumanVerified(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-slate-800 text-blue-600 focus:ring-blue-500"
              />
              <span>
                <strong className="text-white">Human Administrator Verification:</strong> I have visually
                inspected the before/after repair evidence and confirm this repair is ready to be marked{' '}
                <span className="text-emerald-300">Resolved</span>. (If unchecked, status becomes{' '}
                <span className="text-purple-300">Awaiting Verification</span>.)
              </span>
            </label>

            <button type="submit" disabled={submitting} className="civic-btn-primary">
              <Sparkles className="h-4 w-4" />
              {submitting ? 'Analyzing & Uploading...' : 'Run AI Comparison & Save Evidence'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
