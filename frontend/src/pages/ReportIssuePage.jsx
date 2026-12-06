import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Upload,
  MapPin,
  Sparkles,
  Crosshair,
  CheckCircle2,
  Map as MapIcon,
  ArrowRight,
} from 'lucide-react';
import { api } from '../services/api.js';
import { ISSUE_CATEGORIES, DEMO_LOCATION_PRESETS } from '../utils/constants.js';
import { LeafletMap } from '../components/LeafletMap.jsx';
import { AIAnalysisCard } from '../components/AIAnalysisCard.jsx';
import { PriorityBreakdown } from '../components/PriorityBreakdown.jsx';
import { DuplicateAlertPanel } from '../components/DuplicateAlertPanel.jsx';

export function ReportIssuePage() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(ISSUE_CATEGORIES[0]);
  const [address, setAddress] = useState(DEMO_LOCATION_PRESETS[0].address);
  const [latitude, setLatitude] = useState(DEMO_LOCATION_PRESETS[0].lat);
  const [longitude, setLongitude] = useState(DEMO_LOCATION_PRESETS[0].lng);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submissionResult, setSubmissionResult] = useState(null);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setImageFile(null);
      setImagePreview(null);
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Unsupported image format. Please choose a JPEG, PNG, or WebP file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image exceeds 5 MB size limit.');
      return;
    }
    setError('');
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const applyPreset = (preset) => {
    setLatitude(preset.lat);
    setLongitude(preset.lng);
    setAddress(preset.address);
  };

  const handleUseBrowserGeo = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
      },
      () => {
        setError('Unable to retrieve device location. Click on the map or select a demo zone.');
      }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('description', description.trim());
      fd.append('category', category);
      fd.append('latitude', String(latitude));
      fd.append('longitude', String(longitude));
      fd.append('address', address.trim());
      if (imageFile) fd.append('image', imageFile);

      const res = await api.createReport(fd);
      setSubmissionResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submissionResult) {
    const { report, aiAnalysis, potentialDuplicates, priorityBreakdown } = submissionResult;
    return (
      <div className="space-y-6">
        <div role="status" aria-live="polite" className="civic-card border-emerald-500/40 bg-emerald-950/20 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h1 className="text-lg font-bold text-white">
                Report Submitted & Analyzed ({report.reportId})
              </h1>
              <p className="text-sm text-slate-300">
                Saved with status <strong>{report.status}</strong>. Review the automated AI triage,
                smart priority score, and duplicate detection output below.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link to={`/reports/${report.reportId}`} className="civic-btn-primary">
              View Full Case
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/map" className="civic-btn-secondary">
              <MapIcon className="h-4 w-4" />
              Locate on Map
            </Link>
            <button
              type="button"
              onClick={() => {
                setSubmissionResult(null);
                setTitle('');
                setDescription('');
                setImageFile(null);
                setImagePreview(null);
              }}
              className="civic-btn-secondary"
            >
              Submit Another
            </button>
          </div>
        </div>

        <AIAnalysisCard analysis={aiAnalysis} />

        <div className="grid gap-6 lg:grid-cols-2">
          <PriorityBreakdown priority={priorityBreakdown} />
          <DuplicateAlertPanel
            potentialDuplicates={potentialDuplicates}
            duplicateGroupId={report.duplicateGroupId}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Report a Civic Issue</h1>
        <p className="mt-1 text-sm text-slate-400">
          Submit defect evidence for AI classification, duplicate checking, and prioritized municipal
          routing.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <div className="civic-card space-y-4 p-6">
            {error && (
              <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="report-title" className="mb-1.5 block text-xs font-medium text-slate-300">
                Issue Title <span className="text-rose-400">*</span>
              </label>
              <input
                id="report-title"
                type="text"
                required
                minLength={5}
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Deep pothole at Central Transit southbound bus bay"
                className="civic-input"
              />
            </div>

            <div>
              <label htmlFor="report-category" className="mb-1.5 block text-xs font-medium text-slate-300">
                Issue Category <span className="text-rose-400">*</span>
              </label>
              <select
                id="report-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="civic-input"
              >
                {ISSUE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="report-description" className="mb-1.5 block text-xs font-medium text-slate-300">
                Detailed Description <span className="text-rose-400">*</span>
              </label>
              <textarea
                id="report-description"
                rows={4}
                required
                minLength={15}
                maxLength={2000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe safety hazards, approximate size, traffic/pedestrian impact, and landmarks..."
                className="civic-input"
              />
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-slate-300">
                Photographic Evidence (JPEG, PNG, WebP — max 5 MB)
              </span>
              <label
                htmlFor="report-image"
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-[#071022] p-5 text-center transition hover:border-blue-500/60 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/40"
              >
                <Upload className="h-6 w-6 text-blue-400" aria-hidden="true" />
                <span className="mt-2 text-xs font-medium text-slate-300">
                  {imageFile ? imageFile.name : 'Click or press Enter/Space to attach photo for AI Vision analysis'}
                </span>
                <span className="mt-0.5 text-[11px] text-slate-400">
                  Optional, but improves severity estimation & duplicate accuracy
                </span>
                <input
                  id="report-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  className="sr-only"
                />
              </label>

              {imagePreview && (
                <div className="mt-3 overflow-hidden rounded-lg border border-slate-800">
                  <img src={imagePreview} alt="Selected civic issue preview" className="max-h-56 w-full object-cover" />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-5">
          <div className="civic-card space-y-4 p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-white">Location Selection</h2>
              </div>
              <button
                type="button"
                onClick={handleUseBrowserGeo}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-700"
              >
                <Crosshair className="h-3 w-3 text-cyan-400" aria-hidden="true" />
                Use My GPS
              </button>
            </div>

            <p className="text-[11px] text-slate-400">
              Click anywhere on the map to move the pin, or pick a fictional CivicGrid Demo zone to test
              duplicate detection:
            </p>

            <div className="flex flex-wrap gap-1.5">
              {DEMO_LOCATION_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="rounded-md border border-slate-700/80 bg-[#071022] px-2.5 py-1 text-[11px] text-slate-300 hover:border-blue-500/50 hover:text-blue-300"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <LeafletMap
              mode="pick"
              pickedCoords={{ lat: Number(latitude), lng: Number(longitude) }}
              onPickCoords={({ lat, lng }) => {
                setLatitude(lat);
                setLongitude(lng);
              }}
              heightClass="h-[260px]"
            />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="report-latitude" className="mb-1 block text-[11px] text-slate-400">Latitude</label>
                <input
                  id="report-latitude"
                  type="number"
                  step="any"
                  required
                  value={latitude}
                  onChange={(e) => setLatitude(Number(e.target.value))}
                  className="civic-input font-mono text-xs"
                />
              </div>
              <div>
                <label htmlFor="report-longitude" className="mb-1 block text-[11px] text-slate-400">Longitude</label>
                <input
                  id="report-longitude"
                  type="number"
                  step="any"
                  required
                  value={longitude}
                  onChange={(e) => setLongitude(Number(e.target.value))}
                  className="civic-input font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <label htmlFor="report-address" className="mb-1 block text-[11px] text-slate-400">
                Street Address / Landmark (Optional)
              </label>
              <input
                id="report-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g., 140 Transit Plaza West"
                className="civic-input text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="civic-btn-primary w-full py-3 shadow-glow"
            >
              <Sparkles className="h-4 w-4" />
              {submitting ? 'Submitting & Running AI Triage...' : 'Submit Report & Analyze'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
