import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  Sparkles,
  GitMerge,
  Gauge,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  BarChart3,
} from 'lucide-react';
import { api } from '../services/api.js';

export function LandingPage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api
      .getPublicAnalytics()
      .then((data) => setStats(data))
      .catch(() => setStats(null));
  }, []);

  const steps = [
    {
      num: '01',
      title: 'Citizen Submits Evidence',
      desc: 'Upload a photo, pin coordinates on OpenStreetMap, and describe the civic defect in under 30 seconds.',
      icon: Camera,
    },
    {
      num: '02',
      title: 'AI Triage & Duplicate Check',
      desc: 'Gemini Vision/Text (with deterministic fallback) estimates category, severity, and flags nearby duplicate reports.',
      icon: Sparkles,
    },
    {
      num: '03',
      title: 'Transparent Priority Dispatch',
      desc: 'Multi-factor priority scoring combines severity, duplicate corroboration, and location impact for municipal triage.',
      icon: Gauge,
    },
    {
      num: '04',
      title: 'Verified Before & After Proof',
      desc: 'Crews submit after-repair photos; AI compares visual delta and human administrators verify closure.',
      icon: ShieldCheck,
    },
  ];

  const features = [
    {
      title: 'Multimodal AI Issue Analysis',
      desc: 'Structured JSON classification, severity estimation, and actionable inspection guidance—never falsely claiming 100% certainty.',
      icon: Sparkles,
    },
    {
      title: 'Duplicate Detection Engine',
      desc: 'Combines Haversine distance, category matching, text similarity, and image fingerprints without auto-merging uncertain matches.',
      icon: GitMerge,
    },
    {
      title: 'Explainable Priority Scoring',
      desc: 'Every 0–100 priority score displays its exact point breakdown across severity, corroboration, location impact, and evidence.',
      icon: Gauge,
    },
    {
      title: 'Geospatial Issue Map',
      desc: 'Interactive Leaflet + OpenStreetMap dashboard with category markers, severity rings, and live status filtering.',
      icon: MapPin,
    },
    {
      title: 'Human-Gated Resolution Verification',
      desc: 'Side-by-side before/after imagery with AI consistency check and mandatory administrator confirmation.',
      icon: CheckCircle2,
    },
    {
      title: 'Real-Time Civic Analytics',
      desc: 'Track category volumes, severity mix, monthly resolution velocity, and district hotspots with Recharts.',
      icon: BarChart3,
    },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-800/80 bg-gradient-to-b from-[#08132b] via-[#060d1f] to-[#060d1f] py-20 sm:py-28">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.18),transparent_60%)]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1 text-xs font-medium text-blue-300">
              <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
              CivicProof AI — Civic Intelligence & Verification Platform
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
              From Civic Complaints to{' '}
              <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
                Verified Action.
              </span>
            </h1>
            <p className="mt-6 text-base leading-relaxed text-slate-300 sm:text-lg">
              Turn unstructured citizen issue reports into deduplicated, prioritized, and
              auditably verified municipal repairs—powered by multimodal AI triage, geospatial
              clustering, and human-in-the-loop resolution proof.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <Link to="/report" className="civic-btn-primary px-6 py-3 text-base shadow-glow">
                Report a Civic Issue
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="civic-btn-secondary px-6 py-3 text-base">
                Explore Demo Dashboards
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Impact Statistics (Clearly labeled demo data) */}
      <section id="impact" className="border-b border-slate-800/80 bg-[#071022] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
              Platform Impact Snapshot
            </h2>
            <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-0.5 text-[11px] font-medium text-cyan-300">
              {stats?.dataLabel || 'Fictional Demo Dataset (CivicGrid Demo City)'}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="civic-card p-5">
              <p className="text-xs text-slate-400">Tracked Demo Reports</p>
              <p className="mt-2 font-mono text-3xl font-bold text-white">
                {stats?.summary?.total ?? 14}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">Across 5 civic infrastructure categories</p>
            </div>
            <div className="civic-card p-5">
              <p className="text-xs text-slate-400">High-Priority Open Queue</p>
              <p className="mt-2 font-mono text-3xl font-bold text-orange-400">
                {stats?.summary?.highPriority ?? 5}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">Score &ge; 65/100 awaiting completion</p>
            </div>
            <div className="civic-card p-5">
              <p className="text-xs text-slate-400">Verified Resolution Rate</p>
              <p className="mt-2 font-mono text-3xl font-bold text-emerald-400">
                {stats?.summary?.resolutionRate ?? 21.4}%
              </p>
              <p className="mt-1 text-[11px] text-slate-400">Requires human-approved evidence</p>
            </div>
            <div className="civic-card p-5">
              <p className="text-xs text-slate-400">Verified Before/After Cases</p>
              <p className="mt-2 font-mono text-3xl font-bold text-cyan-400">
                {stats?.summary?.verifiedEvidenceCount ?? 3}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">Audit-logged photo comparisons</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">How CivicProof AI Works</h2>
            <p className="mt-2 text-sm text-slate-400">
              End-to-end accountability from citizen intake to auditable field verification.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((s) => (
              <div key={s.num} className="civic-card p-6 transition hover:border-blue-500/40">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-cyan-400">{s.num}</span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400">
                    <s.icon className="h-4 w-4" />
                  </div>
                </div>
                <h3 className="mt-4 text-base font-semibold text-white">{s.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-t border-slate-800/80 bg-[#071022]/60 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">Core Platform Capabilities</h2>
            <p className="mt-2 text-sm text-slate-400">
              Designed for transparency, operational reliability, and responsible AI assistance.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="civic-card p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600/15 text-blue-400">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-white">{f.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{f.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-14 civic-card flex flex-col items-center justify-between gap-6 border-blue-500/30 bg-gradient-to-r from-blue-950/60 to-[#0b162c] p-8 sm:flex-row">
            <div>
              <h3 className="text-xl font-bold text-white">Ready to test the full hackathon workflow?</h3>
              <p className="mt-1 text-sm text-slate-300">
                Sign in with instant Demo Citizen or Municipal Admin access—no external keys required.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/login" className="civic-btn-primary">
                Launch Demo Console
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/register" className="civic-btn-secondary">
                Create Citizen Account
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
