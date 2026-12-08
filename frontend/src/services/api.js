const API_BASE = import.meta.env.VITE_API_URL || '/api';

let tokenGetter = () => localStorage.getItem('civicproof_token');

export function setAuthTokenGetter(fn) {
  tokenGetter = fn;
}

async function request(path, options = {}) {
  const token = await Promise.resolve(tokenGetter());
  const headers = { ...(options.headers || {}) };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : { error: await response.text() };

  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }

  return data;
}

export const api = {
  getSystemStatus: () => request('/auth/status'),
  loginDemo: (email, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  registerDemo: (name, email, password) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),
  syncFirebaseSession: (name) =>
    request('/auth/session', {
      method: 'POST',
      body: JSON.stringify(name ? { name } : {}),
    }),
  getMe: () => request('/auth/me'),

  getReports: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/reports${suffix}`);
  },
  getReportDetail: (reportId) => request(`/reports/${encodeURIComponent(reportId)}`),
  createReport: (formData) =>
    request('/reports', {
      method: 'POST',
      body: formData,
    }),

  updateReportStatus: (reportId, payload) =>
    request(`/admin/reports/${encodeURIComponent(reportId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  reviewDuplicate: (reportId, targetReportId, decision) =>
    request(`/admin/reports/${encodeURIComponent(reportId)}/duplicates`, {
      method: 'POST',
      body: JSON.stringify({ targetReportId, decision }),
    }),
  getAuditLogs: () => request('/admin/audit-logs'),
  resetDemoData: () => request('/admin/demo-reset', { method: 'POST' }),

  getResolutionEvidence: (reportId) => request(`/resolutions/${encodeURIComponent(reportId)}`),
  submitResolutionEvidence: (reportId, formData) =>
    request(`/resolutions/${encodeURIComponent(reportId)}`, {
      method: 'POST',
      body: formData,
    }),
  confirmHumanVerification: (evidenceId, reportId) =>
    request(`/resolutions/${encodeURIComponent(evidenceId)}/verify`, {
      method: 'POST',
      body: JSON.stringify({ reportId }),
    }),

  getPublicAnalytics: () => request('/analytics/public'),
  getAnalytics: () => request('/analytics'),
};
