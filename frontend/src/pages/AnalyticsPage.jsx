import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  CartesianGrid,
  Legend,
} from 'recharts';
import { BarChart3, CheckCircle2, AlertTriangle, TrendingUp } from 'lucide-react';
import { api } from '../services/api.js';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';

const SEVERITY_COLORS = {
  Critical: '#f43f5e',
  High: '#f97316',
  Medium: '#eab308',
  Low: '#10b981',
};

export function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getAnalytics()
      .then((res) => setData(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Aggregating civic analytics..." />;
  if (error) {
    return (
      <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">
        {error}
      </div>
    );
  }

  const { summary, byCategory, bySeverity, monthlyTrends, byArea, dataLabel } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Civic Analytics & Resolution Intelligence</h1>
          <p className="mt-1 text-sm text-slate-400">
            Live breakdown of issue categories, severity, monthly trends, and ward hotspots.
          </p>
        </div>
        <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
          {dataLabel}
        </span>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="civic-card p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Tracked Issues</span>
            <BarChart3 className="h-4 w-4 text-blue-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-white">{summary.total}</p>
        </div>

        <div className="civic-card p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Verified Resolution Rate</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-emerald-400">
            {summary.resolutionRate}%
          </p>
        </div>

        <div className="civic-card p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>High-Priority Active</span>
            <AlertTriangle className="h-4 w-4 text-orange-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-orange-400">{summary.highPriority}</p>
        </div>

        <div className="civic-card p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Human-Verified Repairs</span>
            <TrendingUp className="h-4 w-4 text-cyan-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-cyan-400">
            {summary.verifiedEvidenceCount}
          </p>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div role="region" aria-label="Category-Wise Reports Bar Chart" className="civic-card p-5 lg:col-span-7">
          <h2 className="text-sm font-semibold text-white">Category-Wise Reports (Total vs Resolved)</h2>
          <div className="mt-4 h-72" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="shortName" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0e1b36',
                    borderColor: '#334155',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="total" name="Total Reports" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" name="Verified Resolved" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="sr-only">
            {byCategory.map((c) => (
              <li key={c.category}>{c.category}: {c.total} total, {c.resolved} resolved</li>
            ))}
          </ul>
        </div>

        <div role="region" aria-label="Severity Distribution Chart" className="civic-card p-5 lg:col-span-5">
          <h2 className="text-sm font-semibold text-white">Severity Distribution</h2>
          <div className="mt-4 h-72" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={bySeverity}
                  dataKey="count"
                  nameKey="severity"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={4}
                >
                  {bySeverity.map((entry) => (
                    <Cell
                      key={entry.severity}
                      fill={SEVERITY_COLORS[entry.severity] || '#3b82f6'}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0e1b36',
                    borderColor: '#334155',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="sr-only">
            {bySeverity.map((s) => (
              <li key={s.severity}>{s.severity}: {s.count} reports</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div role="region" aria-label="Monthly Complaint and Resolution Trends Chart" className="civic-card p-5 lg:col-span-6">
          <h2 className="text-sm font-semibold text-white">Monthly Complaint & Resolution Trends</h2>
          <div className="mt-4 h-72" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0e1b36',
                    borderColor: '#334155',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="submitted"
                  name="Submitted"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.25}
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.25}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div role="region" aria-label="Area-Wise Issue Distribution Chart" className="civic-card p-5 lg:col-span-6">
          <h2 className="text-sm font-semibold text-white">Area-Wise Issue Distribution & Avg Priority</h2>
          <div className="mt-4 h-72" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byArea} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis type="number" stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="area"
                  stroke="#94a3b8"
                  fontSize={11}
                  width={150}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0e1b36',
                    borderColor: '#334155',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="total" name="Issues" fill="#06b6d4" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
