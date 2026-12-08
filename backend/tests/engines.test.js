import test from 'node:test';
import assert from 'node:assert/strict';
import { haversineDistanceMeters } from '../src/utils/geo.js';
import { computeTextSimilarity, detectPotentialDuplicates } from '../src/services/duplicateService.js';
import { computePriorityScore } from '../src/services/priorityService.js';
import { analyzeCivicIssue, compareResolutionEvidence } from '../src/services/aiService.js';
import path from 'node:path';
import {
  validateReportPayload,
  verifyImageMagicBytes,
  sanitizeText,
  isValidResourceId,
} from '../src/utils/validators.js';
import {
  resolveSafePath,
  assertSafePathSegment,
  isWithinDirectory,
} from '../src/utils/safePath.js';
import { saveUploadedImage } from '../src/services/dataStore.js';

test('haversineDistanceMeters accurately measures nearby coordinates', () => {
  const dist = haversineDistanceMeters(40.7336, -73.9906, 40.7337, -73.9904);
  assert.ok(dist > 10 && dist < 40, `Expected ~20m, got ${dist}m`);
});

test('computeTextSimilarity scores similar civic descriptions higher than unrelated ones', () => {
  const simSame = computeTextSimilarity(
    'Deep crater pothole in bus bay lane near transit plaza',
    'Bus bay pothole causing vehicles to swerve at transit plaza'
  );
  const simDiff = computeTextSimilarity(
    'Deep crater pothole in bus bay lane near transit plaza',
    'Flickering streetlight bulb in maplecrest park gate'
  );
  assert.ok(simSame > simDiff, `Expected ${simSame} > ${simDiff}`);
});

test('detectPotentialDuplicates identifies nearby match without auto-merging', async () => {
  const candidate = {
    reportId: 'REP-NEW',
    title: 'Large pothole at Central Transit bus bay',
    description: 'Deep asphalt crater right at the southbound bus boarding lane.',
    category: 'Potholes & Roads',
    latitude: 40.73365,
    longitude: -73.99055,
    imageMeta: null,
  };
  const existing = [
    {
      reportId: 'REP-OLD',
      title: 'Deep crater pothole in Central Transit bus bay lane',
      description: 'Large jagged asphalt pothole at southbound bus boarding bay.',
      category: 'Potholes & Roads',
      status: 'In Progress',
      latitude: 40.7336,
      longitude: -73.9906,
      imageMeta: null,
    },
  ];
  const matches = await detectPotentialDuplicates(candidate, existing);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].targetReportId, 'REP-OLD');
  assert.equal(matches[0].reviewStatus, 'Pending Admin Review');
  assert.ok(matches[0].overallScore >= 0.65);
});

test('computePriorityScore produces transparent breakdown and disclaimer', () => {
  const result = computePriorityScore({
    severity: 'Critical',
    duplicateCount: 2,
    latitude: 40.7249,
    longitude: -73.9941,
    address: 'Harborview Medical Pkwy',
    description: 'Burst water main outside hospital emergency gate',
    hasImage: true,
    aiConfidence: 0.9,
    status: 'Approved',
  });
  assert.ok(result.priorityScore >= 75 && result.priorityScore <= 100);
  assert.equal(result.priorityLevel, 'Critical');
  assert.equal(result.reasons.length, 4);
  assert.ok(result.disclaimer.includes('does not represent an official government assessment'));
});

test('AI service fallback labels predictions as estimates and enforces human verification', async () => {
  const analysis = await analyzeCivicIssue({
    title: 'Burst pipe flooding sidewalk',
    description: 'Pressurized water leak flooding main road intersection near hospital.',
    selectedCategory: 'Water Leakage',
    imageBuffer: null,
    imageMimeType: null,
    imageMeta: null,
  });
  assert.equal(analysis.isEstimate, true);
  assert.ok(analysis.suggestedCategory);
  assert.ok(analysis.estimatedSeverity);

  const comparison = await compareResolutionEvidence({
    report: { category: 'Water Leakage', title: 'Burst pipe' },
    notes: 'Replaced fractured valve and patched sidewalk.',
    beforeBuffer: Buffer.from('before-bytes-sample'),
    beforeMimeType: 'image/png',
    afterBuffer: Buffer.from('after-bytes-sample-repaired'),
    afterMimeType: 'image/png',
  });
  assert.equal(comparison.requiresHumanVerification, true);
  assert.equal(comparison.isEstimate, true);
});

test('validators sanitize text, validate payloads, and check image magic bytes', () => {
  assert.equal(sanitizeText('  <script>alert(1)</script>  '), 'scriptalert(1)/script');

  const valid = validateReportPayload({
    title: 'Broken crosswalk lamp',
    description: 'Streetlight above Oakridge Elementary crosswalk is completely dark.',
    category: 'Broken Streetlights',
    latitude: '40.7282',
    longitude: '-73.9812',
    address: '88 Oakridge Ln',
  });
  assert.equal(valid.valid, true);

  const invalid = validateReportPayload({
    title: 'Hi',
    description: 'Too short',
    category: 'Unknown',
    latitude: '999',
    longitude: '-73.9',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.length >= 3);

  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const jpgMagic = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.equal(verifyImageMagicBytes(pngMagic, 'image/png'), true);
  assert.equal(verifyImageMagicBytes(jpgMagic, 'image/jpeg'), true);
  assert.equal(verifyImageMagicBytes(Buffer.from('not-an-image-bytes'), 'image/png'), false);

  assert.equal(isValidResourceId('REP-2026-1001'), true);
  assert.equal(isValidResourceId('../etc/passwd'), false);
  assert.equal(isValidResourceId('REP/2026'), false);
});

test('safePath utilities prevent path traversal, null bytes, and invalid extensions', async () => {
  const baseDir = path.resolve(process.cwd(), 'uploads');
  assert.equal(isWithinDirectory(baseDir, path.join(baseDir, 'test.png')), true);
  assert.equal(isWithinDirectory(baseDir, path.resolve(baseDir, '../data/runtime-demo-store.json')), false);

  const safeTarget = resolveSafePath(baseDir, 'reports-123-abc.png', {
    allowedExtensions: ['.png', '.jpg', '.webp'],
    flatFilenameOnly: true,
  });
  assert.equal(safeTarget, path.join(baseDir, 'reports-123-abc.png'));

  assert.throws(() =>
    resolveSafePath(baseDir, '../data/runtime-demo-store.json', { flatFilenameOnly: true })
  );
  assert.throws(() =>
    resolveSafePath(baseDir, 'nested/file.png', { flatFilenameOnly: true })
  );
  assert.throws(() =>
    resolveSafePath(baseDir, 'file.png\0.jpg', { flatFilenameOnly: true })
  );
  assert.throws(() =>
    resolveSafePath(baseDir, 'evil.svg', { allowedExtensions: ['.png'], flatFilenameOnly: true })
  );
  assert.throws(() => assertSafePathSegment('../admin', 'ownerId'));
  assert.equal(assertSafePathSegment('REP-2026-1001', 'ownerId'), 'REP-2026-1001');

  await assert.rejects(() => saveUploadedImage(Buffer.from('abc'), 'image/png', '../etc', 'u1'));
  await assert.rejects(() => saveUploadedImage(Buffer.from('abc'), 'image/png', 'reports', '../u1'));
  await assert.rejects(() => saveUploadedImage(Buffer.from('abc'), 'image/svg+xml', 'reports', 'u1'));
});
