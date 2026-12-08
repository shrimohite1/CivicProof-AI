import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';
import { getFirebaseServices } from '../config/firebase.js';
import { buildDemoSeedData } from '../data/demoSeed.js';
import { assertSafePathSegment, resolveSafePath } from '../utils/safePath.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const DEMO_STORE_FILENAME = 'runtime-demo-store.json';
const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');
const ALLOWED_UPLOAD_FOLDERS = new Set(['reports', 'resolutions']);
const UPLOAD_EXT_MAP = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

let demoState = null;

function ensureUploadsDir() {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function getDemoStoreFilePath({ mustExist = false } = {}) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  return resolveSafePath(DATA_DIR, DEMO_STORE_FILENAME, {
    allowedExtensions: ['.json'],
    flatFilenameOnly: true,
    mustExist,
  });
}

function loadDemoState() {
  if (demoState) return demoState;
  const storePath = getDemoStoreFilePath();
  if (fs.existsSync(storePath)) {
    try {
      const verifiedPath = getDemoStoreFilePath({ mustExist: true });
      demoState = JSON.parse(fs.readFileSync(verifiedPath, 'utf-8'));
      return demoState;
    } catch {
      // Rebuild if corrupted
    }
  }
  demoState = buildDemoSeedData();
  saveDemoState();
  return demoState;
}

function saveDemoState() {
  if (!demoState) return;
  const storePath = getDemoStoreFilePath();
  fs.writeFileSync(storePath, JSON.stringify(demoState, null, 2), 'utf-8');
}

function useFirestore() {
  const fb = getFirebaseServices();
  return fb.isConfigured && !env.demoMode ? fb : null;
}

export function getSystemMode() {
  const fb = getFirebaseServices();
  const usingFirestore = Boolean(fb.isConfigured && !env.demoMode);
  return {
    databaseMode: usingFirestore ? 'firestore' : 'demo',
    isDemoMode: !usingFirestore,
    firebaseConfigured: fb.isConfigured,
    aiMode: env.hasGeminiKey ? 'gemini' : 'deterministic-fallback',
    geminiConfigured: env.hasGeminiKey,
    geminiModel: env.hasGeminiKey ? env.geminiModel : null,
  };
}

export function resetDemoData() {
  demoState = buildDemoSeedData();
  saveDemoState();
  return { reset: true, reportCount: demoState.reports.length };
}

// ---------- USERS ----------
export async function findUserByEmail(email) {
  const normalized = email.toLowerCase().trim();
  const fb = useFirestore();
  if (fb) {
    const snap = await fb.db.collection('users').where('email', '==', normalized).limit(1).get();
    return snap.empty ? null : snap.docs[0].data();
  }
  const state = loadDemoState();
  return state.users.find((u) => u.email.toLowerCase() === normalized) || null;
}

export async function findUserById(uid) {
  const fb = useFirestore();
  if (fb) {
    const doc = await fb.db.collection('users').doc(uid).get();
    return doc.exists ? doc.data() : null;
  }
  const state = loadDemoState();
  return state.users.find((u) => u.uid === uid) || null;
}

export async function createUserRecord(userObj) {
  const fb = useFirestore();
  if (fb) {
    await fb.db.collection('users').doc(userObj.uid).set(userObj);
    return userObj;
  }
  const state = loadDemoState();
  state.users.push(userObj);
  saveDemoState();
  return userObj;
}

export async function updateUserName(uid, name) {
  const fb = useFirestore();
  if (fb) {
    const ref = fb.db.collection('users').doc(uid);
    await ref.update({ name });
    const updated = await ref.get();
    return updated.data();
  }
  const state = loadDemoState();
  const idx = state.users.findIndex((u) => u.uid === uid);
  if (idx === -1) return null;
  state.users[idx] = { ...state.users[idx], name };
  saveDemoState();
  return state.users[idx];
}

// ---------- FILE STORAGE ----------
export async function saveUploadedImage(buffer, mimetype, folder = 'reports', ownerId = 'anon') {
  if (!buffer) return null;
  if (!ALLOWED_UPLOAD_FOLDERS.has(folder)) {
    throw new Error('Invalid upload folder.');
  }
  if (!Object.hasOwn(UPLOAD_EXT_MAP, mimetype)) {
    throw new Error('Unsupported image MIME type.');
  }
  const safeOwnerId = assertSafePathSegment(String(ownerId || 'anon'), 'ownerId');
  const ext = UPLOAD_EXT_MAP[mimetype];
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;

  const fb = useFirestore();
  if (fb && fb.storage) {
    const bucket = fb.storage.bucket();
    const objectPath = `${folder}/${safeOwnerId}/${filename}`;
    const file = bucket.file(objectPath);
    await file.save(buffer, {
      metadata: { contentType: mimetype },
    });
    const [signedUrl] = await file.getSignedUrl({
      action: 'read',
      expires: Date.now() + 365 * 24 * 60 * 60 * 1000,
    });
    return signedUrl;
  }

  ensureUploadsDir();
  const safeName = `${folder}-${filename}`;
  const targetPath = resolveSafePath(UPLOADS_DIR, safeName, {
    allowedExtensions: ['.jpg', '.png', '.webp'],
    flatFilenameOnly: true,
  });
  fs.writeFileSync(targetPath, buffer, { flag: 'wx' });
  return `/uploads/${safeName}`;
}

// ---------- REPORTS ----------
export async function listReports({
  userId = null,
  category = null,
  status = null,
  duplicateGroupId = null,
  limitCount = 200,
} = {}) {
  const fb = useFirestore();
  let items;
  if (fb) {
    let query = fb.db.collection('reports');
    if (userId) query = query.where('userId', '==', userId);
    if (category) query = query.where('category', '==', category);
    if (status) query = query.where('status', '==', status);
    if (duplicateGroupId) query = query.where('duplicateGroupId', '==', duplicateGroupId);
    const snap = await query.limit(limitCount).get();
    items = snap.docs.map((d) => d.data());
  } else {
    const state = loadDemoState();
    items = state.reports
      .filter((r) => {
        if (userId && r.userId !== userId) return false;
        if (category && r.category !== category) return false;
        if (status && r.status !== status) return false;
        if (duplicateGroupId && r.duplicateGroupId !== duplicateGroupId) return false;
        return true;
      })
      .slice(0, limitCount);
  }

  return items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function listReportsByDuplicateGroup(duplicateGroupId, limitCount = 50) {
  if (!duplicateGroupId) return [];
  return listReports({ duplicateGroupId, limitCount });
}

export async function listDuplicateCandidatePool(limitCount = 100) {
  const fb = useFirestore();
  if (fb) {
    const snap = await fb.db
      .collection('reports')
      .orderBy('createdAt', 'desc')
      .limit(limitCount)
      .get();
    return snap.docs.map((d) => d.data());
  }
  const state = loadDemoState();
  return [...state.reports]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, limitCount);
}

export async function getReportById(reportId) {
  const fb = useFirestore();
  if (fb) {
    const doc = await fb.db.collection('reports').doc(reportId).get();
    return doc.exists ? doc.data() : null;
  }
  const state = loadDemoState();
  return state.reports.find((r) => r.reportId === reportId) || null;
}

export async function createReportRecord(report) {
  const fb = useFirestore();
  if (fb) {
    await fb.db.collection('reports').doc(report.reportId).set(report);
    return report;
  }
  const state = loadDemoState();
  state.reports.unshift(report);
  saveDemoState();
  return report;
}

export async function updateReportRecord(reportId, updates) {
  const fb = useFirestore();
  const patched = { ...updates, updatedAt: new Date().toISOString() };
  if (fb) {
    const ref = fb.db.collection('reports').doc(reportId);
    await ref.update(patched);
    const updated = await ref.get();
    return updated.data();
  }
  const state = loadDemoState();
  const idx = state.reports.findIndex((r) => r.reportId === reportId);
  if (idx === -1) return null;
  state.reports[idx] = { ...state.reports[idx], ...patched };
  saveDemoState();
  return state.reports[idx];
}

export async function groupDuplicatesAtomic({
  reportId,
  targetReportId,
  groupId,
  updatedPotential,
  computePriorityFn,
  auditEntry,
}) {
  const fb = useFirestore();
  const now = new Date().toISOString();

  if (fb) {
    return fb.db.runTransaction(async (tx) => {
      const reportRef = fb.db.collection('reports').doc(reportId);
      const targetRef = fb.db.collection('reports').doc(targetReportId);
      const groupQuery = fb.db
        .collection('reports')
        .where('duplicateGroupId', '==', groupId)
        .limit(50);

      const [reportSnap, targetSnap, groupSnap] = await Promise.all([
        tx.get(reportRef),
        tx.get(targetRef),
        tx.get(groupQuery),
      ]);

      if (!reportSnap.exists || !targetSnap.exists) {
        return null;
      }

      const report = reportSnap.data();
      const target = targetSnap.data();
      const existingIds = new Set(groupSnap.docs.map((d) => d.id));
      existingIds.add(reportId);
      existingIds.add(targetReportId);
      const dupCount = Math.max(1, existingIds.size - 1);

      const reportPriority = computePriorityFn(report, dupCount);
      const targetPriority = computePriorityFn(target, dupCount);

      const reportPatch = {
        duplicateGroupId: groupId,
        potentialDuplicates: updatedPotential,
        priorityScore: reportPriority.priorityScore,
        priorityLevel: reportPriority.priorityLevel,
        priorityBreakdown: reportPriority,
        updatedAt: now,
      };
      const targetPatch = {
        duplicateGroupId: groupId,
        priorityScore: targetPriority.priorityScore,
        priorityLevel: targetPriority.priorityLevel,
        priorityBreakdown: targetPriority,
        updatedAt: now,
      };

      tx.update(reportRef, reportPatch);
      tx.update(targetRef, targetPatch);
      if (auditEntry) {
        const logRef = fb.db.collection('auditLogs').doc(auditEntry.logId);
        tx.set(logRef, auditEntry);
      }

      return { updatedReport: { ...report, ...reportPatch }, groupId };
    });
  }

  const state = loadDemoState();
  const rIdx = state.reports.findIndex((r) => r.reportId === reportId);
  const tIdx = state.reports.findIndex((r) => r.reportId === targetReportId);
  if (rIdx === -1 || tIdx === -1) return null;

  const report = state.reports[rIdx];
  const target = state.reports[tIdx];
  const groupIds = new Set(
    state.reports.filter((r) => r.duplicateGroupId === groupId).map((r) => r.reportId)
  );
  groupIds.add(reportId);
  groupIds.add(targetReportId);
  const dupCount = Math.max(1, groupIds.size - 1);

  const reportPriority = computePriorityFn(report, dupCount);
  const targetPriority = computePriorityFn(target, dupCount);

  state.reports[rIdx] = {
    ...report,
    duplicateGroupId: groupId,
    potentialDuplicates: updatedPotential,
    priorityScore: reportPriority.priorityScore,
    priorityLevel: reportPriority.priorityLevel,
    priorityBreakdown: reportPriority,
    updatedAt: now,
  };
  state.reports[tIdx] = {
    ...target,
    duplicateGroupId: groupId,
    priorityScore: targetPriority.priorityScore,
    priorityLevel: targetPriority.priorityLevel,
    priorityBreakdown: targetPriority,
    updatedAt: now,
  };
  if (auditEntry) {
    state.auditLogs.unshift(auditEntry);
  }
  saveDemoState();
  return { updatedReport: state.reports[rIdx], groupId };
}

// ---------- RESOLUTION EVIDENCE ----------
export async function listResolutionEvidenceByReport(reportId) {
  const fb = useFirestore();
  if (fb) {
    const snap = await fb.db
      .collection('resolutionEvidence')
      .where('reportId', '==', reportId)
      .get();
    return snap.docs.map((d) => d.data()).sort((a, b) => new Date(b.verifiedAt) - new Date(a.verifiedAt));
  }
  const state = loadDemoState();
  return state.resolutionEvidence
    .filter((e) => e.reportId === reportId)
    .sort((a, b) => new Date(b.verifiedAt) - new Date(a.verifiedAt));
}

export async function listAllResolutionEvidence() {
  const fb = useFirestore();
  if (fb) {
    const snap = await fb.db.collection('resolutionEvidence').get();
    return snap.docs.map((d) => d.data());
  }
  return loadDemoState().resolutionEvidence;
}

export async function createResolutionEvidenceRecord(evidence) {
  const fb = useFirestore();
  if (fb) {
    await fb.db.collection('resolutionEvidence').doc(evidence.evidenceId).set(evidence);
    return evidence;
  }
  const state = loadDemoState();
  state.resolutionEvidence.unshift(evidence);
  saveDemoState();
  return evidence;
}

export async function updateResolutionEvidenceRecord(evidenceId, updates) {
  const fb = useFirestore();
  if (fb) {
    const ref = fb.db.collection('resolutionEvidence').doc(evidenceId);
    await ref.update(updates);
    const updated = await ref.get();
    return updated.data();
  }
  const state = loadDemoState();
  const idx = state.resolutionEvidence.findIndex((e) => e.evidenceId === evidenceId);
  if (idx === -1) return null;
  state.resolutionEvidence[idx] = { ...state.resolutionEvidence[idx], ...updates };
  saveDemoState();
  return state.resolutionEvidence[idx];
}

// ---------- AUDIT LOGS ----------
export async function createAuditLog(entry) {
  const fb = useFirestore();
  if (fb) {
    await fb.db.collection('auditLogs').doc(entry.logId).set(entry);
    return entry;
  }
  const state = loadDemoState();
  state.auditLogs.unshift(entry);
  saveDemoState();
  return entry;
}

export async function listAuditLogs(limit = 50) {
  const fb = useFirestore();
  if (fb) {
    const snap = await fb.db
      .collection('auditLogs')
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .get();
    return snap.docs.map((d) => d.data());
  }
  const state = loadDemoState();
  return [...state.auditLogs]
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, limit);
}

export async function listAuditLogsByReport(reportId, limit = 30) {
  const fb = useFirestore();
  if (fb) {
    const snap = await fb.db
      .collection('auditLogs')
      .where('reportId', '==', reportId)
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .get();
    return snap.docs.map((d) => d.data());
  }
  const state = loadDemoState();
  return state.auditLogs
    .filter((l) => l.reportId === reportId)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, limit);
}
