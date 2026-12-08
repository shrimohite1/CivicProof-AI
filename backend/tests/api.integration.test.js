import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.NODE_ENV = 'test';
process.env.DEMO_MODE = 'true';

const { default: app } = await import('../src/index.js');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.resolve(__dirname, '../uploads');

const VALID_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415408d763f8ffff3f0005fe02fea73581840000000049454e44ae426082',
  'hex'
);

let server;
let baseUrl;
let citizenToken;
let secondCitizenToken;
let adminToken;
let createdReportId;
let createdEvidenceId;

test.before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
});

test.after(async () => {
  if (adminToken) {
    await fetch(`${baseUrl}/admin/demo-reset`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    }).catch(() => {});
  }
  // Remove test-generated upload artifacts
  if (fs.existsSync(UPLOADS_DIR)) {
    for (const f of fs.readdirSync(UPLOADS_DIR)) {
      if (f !== '.gitkeep') {
        fs.rmSync(path.join(UPLOADS_DIR, f), { force: true });
      }
    }
  }
  await new Promise((resolve) => server.close(resolve));
});

test('Public health and analytics endpoints respond without auth', async () => {
  const health = await fetch(`${baseUrl}/health`).then((r) => r.json());
  assert.equal(health.ok, true);
  assert.equal(health.databaseMode, 'demo');

  const pub = await fetch(`${baseUrl}/analytics/public`).then((r) => r.json());
  assert.ok(pub.summary.total >= 14);
});

test('Unauthenticated requests to protected routes return 401', async () => {
  const res = await fetch(`${baseUrl}/reports`);
  assert.equal(res.status, 401);
});

test('Registration enforces citizen role and rejects invalid passwords', async () => {
  const bad = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Test User', email: 'short@test.demo', password: '123' }),
  });
  assert.equal(bad.status, 400);

  const uniqueEmail = `citizen_${Date.now()}@test.demo`;
  const reg = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'New Citizen',
      email: uniqueEmail,
      password: 'StrongPassword123',
      role: 'admin', // Attempted escalation must be ignored
    }),
  });
  assert.equal(reg.status, 201);
  const data = await reg.json();
  assert.equal(data.user.role, 'citizen');
  secondCitizenToken = data.token;
});

test('Demo citizen and admin logins succeed and enforce RBAC', async () => {
  const badLogin = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'citizen@civicproof.demo', password: 'WrongPassword' }),
  });
  assert.equal(badLogin.status, 401);

  const cit = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'citizen@civicproof.demo', password: 'CitizenDemo!2026' }),
  }).then((r) => r.json());
  assert.ok(cit.token);
  assert.equal(cit.user.role, 'citizen');
  citizenToken = cit.token;

  const adm = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@civicproof.demo', password: 'AdminDemo!2026' }),
  }).then((r) => r.json());
  assert.ok(adm.token);
  assert.equal(adm.user.role, 'admin');
  adminToken = adm.token;

  // Citizen cannot access admin endpoints
  const forbidden = await fetch(`${baseUrl}/admin/audit-logs`, {
    headers: { Authorization: `Bearer ${citizenToken}` },
  });
  assert.equal(forbidden.status, 403);
});

test('Upload middleware rejects spoofed image magic bytes', async () => {
  const fd = new FormData();
  fd.append('title', 'Spoofed Image Upload Test');
  fd.append('description', 'Testing that non-PNG payload claiming image/png is rejected.');
  fd.append('category', 'Potholes & Roads');
  fd.append('latitude', '40.7336');
  fd.append('longitude', '-73.9905');
  fd.append('image', new Blob([Buffer.from('not-a-real-png-file')], { type: 'image/png' }), 'fake.png');

  const res = await fetch(`${baseUrl}/reports`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: fd,
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.match(body.error, /signature verification/i);
});

test('Citizen report submission runs AI fallback, duplicate detection, and strips PII from other citizens', async () => {
  const fd = new FormData();
  fd.append('title', 'Integration Test Bus Bay Pothole');
  fd.append('description', 'Deep asphalt pothole right at Central Transit southbound bus bay.');
  fd.append('category', 'Potholes & Roads');
  fd.append('latitude', '40.73361');
  fd.append('longitude', '-73.99057');
  fd.append('address', '140 Transit Plaza West');
  fd.append('image', new Blob([VALID_PNG], { type: 'image/png' }), 'pothole.png');

  const res = await fetch(`${baseUrl}/reports`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: fd,
  });
  assert.equal(res.status, 201);
  const data = await res.json();
  createdReportId = data.report.reportId;

  assert.equal(data.aiAnalysis.isEstimate, true);
  assert.equal(data.aiAnalysis.isFallback, true);
  assert.ok(data.potentialDuplicates.length >= 1);
  assert.equal(data.report.duplicateGroupId, null); // Never auto-merged
  assert.ok(data.priorityBreakdown.priorityScore >= 50);

  // Second citizen viewing community reports must not see creator's userId or real reporterName
  const listRes = await fetch(`${baseUrl}/reports`, {
    headers: { Authorization: `Bearer ${secondCitizenToken}` },
  }).then((r) => r.json());

  const target = listRes.reports.find((r) => r.reportId === createdReportId);
  assert.ok(target);
  assert.equal(target.userId, undefined);
  assert.equal(target.reporterName, 'Community Member');

  // Detail endpoint also strips PII for other citizens
  const detailRes = await fetch(`${baseUrl}/reports/${createdReportId}`, {
    headers: { Authorization: `Bearer ${secondCitizenToken}` },
  }).then((r) => r.json());
  assert.equal(detailRes.report.userId, undefined);
  assert.equal(detailRes.report.reporterName, 'Community Member');
});

test('Admin workflow approves report, groups duplicates atomically, and enforces human-gated resolution verification', async () => {
  // Approve report
  const approveRes = await fetch(`${baseUrl}/admin/reports/${createdReportId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: 'Approved', adminNotes: 'Approved for bus bay crew' }),
  });
  assert.equal(approveRes.status, 200);
  const approved = await approveRes.json();
  assert.equal(approved.report.status, 'Approved');

  // Group duplicate with REP-2026-1001 atomically
  const groupRes = await fetch(`${baseUrl}/admin/reports/${createdReportId}/duplicates`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ targetReportId: 'REP-2026-1001', decision: 'confirm' }),
  });
  assert.equal(groupRes.status, 200);
  const grouped = await groupRes.json();
  assert.ok(grouped.duplicateGroupId);
  assert.equal(grouped.report.duplicateGroupId, grouped.duplicateGroupId);

  // Cannot jump directly to Resolved without verified evidence
  const directResolve = await fetch(`${baseUrl}/admin/reports/${createdReportId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: 'Resolved' }),
  });
  assert.equal(directResolve.status, 400);

  // Upload resolution evidence without checking humanVerified
  const evFd = new FormData();
  evFd.append('afterImage', new Blob([VALID_PNG], { type: 'image/png' }), 'after.png');
  evFd.append('notes', 'Milled asphalt edges and laid hot-mix patch.');
  evFd.append('humanVerified', 'false');

  const evRes = await fetch(`${baseUrl}/resolutions/${createdReportId}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: evFd,
  });
  assert.equal(evRes.status, 201);
  const evData = await evRes.json();
  createdEvidenceId = evData.evidence.evidenceId;

  assert.equal(evData.evidence.aiComparison.requiresHumanVerification, true);
  assert.equal(evData.report.status, 'Awaiting Verification');

  // Citizen cannot confirm human verification
  const citizenVerify = await fetch(`${baseUrl}/resolutions/${createdEvidenceId}/verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${citizenToken}`,
    },
    body: JSON.stringify({ reportId: createdReportId }),
  });
  assert.equal(citizenVerify.status, 403);

  // Admin confirms human verification -> Resolved
  const adminVerify = await fetch(`${baseUrl}/resolutions/${createdEvidenceId}/verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ reportId: createdReportId }),
  });
  assert.equal(adminVerify.status, 200);
  const verified = await adminVerify.json();
  assert.equal(verified.report.status, 'Resolved');
});

test('Security hardening blocks path traversal on static assets, invalid IDs, and internal error leaks', async () => {
  const originUrl = baseUrl.replace(/\/api$/, '');

  // Legitimate demo SVG is served with nosniff and restrictive CSP
  const validDemoImg = await fetch(`${originUrl}/demo-images/pothole-before.svg`);
  assert.equal(validDemoImg.status, 200);
  assert.equal(validDemoImg.headers.get('x-content-type-options'), 'nosniff');
  assert.match(validDemoImg.headers.get('content-security-policy') || '', /default-src 'none'/);

  // Dotfile and traversal attempts must be rejected
  const dotfileRes = await fetch(`${originUrl}/uploads/.gitkeep`);
  assert.equal(dotfileRes.status, 400);

  const traversalRes = await fetch(`${originUrl}/uploads/%2e%2e%2Fdata%2Fruntime-demo-store.json`);
  assert.equal(traversalRes.status, 400);

  const demoTraversal = await fetch(`${originUrl}/demo-images/evil.png`);
  assert.equal(demoTraversal.status, 400);

  // Invalid reportId with traversal characters is rejected with 400
  const badIdRes = await fetch(`${baseUrl}/reports/bad..id!`, {
    headers: { Authorization: `Bearer ${citizenToken}` },
  });
  assert.equal(badIdRes.status, 400);

  // Malformed JSON does not expose internal parser error message
  const badJsonRes = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad-json',
  });
  assert.equal(badJsonRes.status, 400);
  const badJsonBody = await badJsonRes.json();
  assert.equal(badJsonBody.error, 'Invalid JSON request payload.');
});
