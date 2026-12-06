const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function resolveMediaUrl(url) {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  if (API_BASE.startsWith('http')) {
    const origin = API_BASE.replace(/\/api\/?$/, '');
    return `${origin}${url.startsWith('/') ? '' : '/'}${url}`;
  }
  return url;
}

export function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getStatusBadgeClass(status) {
  const map = {
    Submitted: 'border-slate-600/60 bg-slate-800/80 text-slate-200',
    'Under Review': 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    Approved: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
    'In Progress': 'border-blue-500/40 bg-blue-500/15 text-blue-300',
    'Awaiting Verification': 'border-purple-500/40 bg-purple-500/15 text-purple-300',
    Resolved: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    Rejected: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
  };
  return map[status] || map.Submitted;
}

export function getSeverityBadgeClass(severity) {
  const map = {
    Critical: 'border-rose-500/50 bg-rose-500/15 text-rose-300',
    High: 'border-orange-500/50 bg-orange-500/15 text-orange-300',
    Medium: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    Low: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  };
  return map[severity] || map.Medium;
}
