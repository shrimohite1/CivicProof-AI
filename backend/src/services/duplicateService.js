import crypto from 'crypto';
import { haversineDistanceMeters } from '../utils/geo.js';
import { assistDuplicateAssessment } from './aiService.js';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'near', 'there', 'here',
  'have', 'has', 'been', 'very', 'into', 'onto', 'over', 'under', 'issue', 'problem',
  'report', 'reported', 'please', 'fix', 'area', 'street', 'road', 'city',
]);

function tokenize(text) {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

function getBigrams(tokens) {
  const bigrams = new Set();
  for (let i = 0; i < tokens.length - 1; i++) {
    bigrams.add(`${tokens[i]}_${tokens[i + 1]}`);
  }
  return bigrams;
}

/**
 * Computes normalized text similarity (0..1) combining Jaccard token overlap,
 * Cosine term-frequency similarity, and bigram overlap.
 */
export function computeTextSimilarity(textA, textB) {
  const tokensA = tokenize(textA);
  const tokensB = tokenize(textB);
  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  const setA = new Set(tokensA);
  const setB = new Set(tokensB);

  let intersection = 0;
  for (const t of setA) {
    if (setB.has(t)) intersection++;
  }
  const union = new Set([...setA, ...setB]).size;
  const jaccard = union > 0 ? intersection / union : 0;

  // Cosine TF similarity
  const freqA = {};
  const freqB = {};
  for (const t of tokensA) freqA[t] = (freqA[t] || 0) + 1;
  for (const t of tokensB) freqB[t] = (freqB[t] || 0) + 1;

  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (const [k, v] of Object.entries(freqA)) {
    magA += v * v;
    if (freqB[k]) dot += v * freqB[k];
  }
  for (const v of Object.values(freqB)) magB += v * v;
  const cosine = magA > 0 && magB > 0 ? dot / (Math.sqrt(magA) * Math.sqrt(magB)) : 0;

  // Bigram overlap
  const biA = getBigrams(tokensA);
  const biB = getBigrams(tokensB);
  let biInter = 0;
  for (const b of biA) if (biB.has(b)) biInter++;
  const biUnion = new Set([...biA, ...biB]).size;
  const bigram = biUnion > 0 ? biInter / biUnion : 0;

  return Number((0.4 * jaccard + 0.45 * cosine + 0.15 * bigram).toFixed(2));
}

/**
 * Extracts lightweight deterministic image characteristics (dimensions, aspect ratio,
 * byte-profile histogram) for safe comparison without external native image binaries.
 */
export function extractImageCharacteristics(buffer, mimetype) {
  if (!buffer || buffer.length === 0) return null;

  let width = null;
  let height = null;

  // Read PNG IHDR dimensions if PNG
  if (mimetype === 'image/png' && buffer.length >= 24) {
    width = buffer.readUInt32BE(16);
    height = buffer.readUInt32BE(20);
  }

  // Coarse 8-bin byte distribution signature for structural similarity
  const bins = new Array(8).fill(0);
  const step = Math.max(1, Math.floor(buffer.length / 512));
  let sampled = 0;
  for (let i = 0; i < buffer.length; i += step) {
    const bin = Math.min(7, Math.floor(buffer[i] / 32));
    bins[bin]++;
    sampled++;
  }
  const normalizedHistogram = bins.map((c) => Number((c / Math.max(1, sampled)).toFixed(3)));
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 16);

  return {
    mimetype,
    byteSize: buffer.length,
    dimensions: width && height ? `${width}x${height}` : null,
    aspectRatio: width && height ? Number((width / height).toFixed(2)) : null,
    histogram: normalizedHistogram,
    fingerprint: sha256,
  };
}

export function computeImageSimilarity(metaA, metaB) {
  if (!metaA || !metaB) return { score: 0, reason: 'One or both reports lack image characteristics' };

  if (metaA.fingerprint && metaB.fingerprint && metaA.fingerprint === metaB.fingerprint) {
    return { score: 1.0, reason: 'Identical image file fingerprint detected' };
  }

  let score = 0;
  const reasons = [];

  if (metaA.aspectRatio && metaB.aspectRatio) {
    const diff = Math.abs(metaA.aspectRatio - metaB.aspectRatio);
    if (diff < 0.08) {
      score += 0.35;
      reasons.push('matching aspect ratio');
    }
  }

  if (Array.isArray(metaA.histogram) && Array.isArray(metaB.histogram)) {
    let l1 = 0;
    for (let i = 0; i < Math.min(metaA.histogram.length, metaB.histogram.length); i++) {
      l1 += Math.abs(metaA.histogram[i] - metaB.histogram[i]);
    }
    const histSim = Math.max(0, 1 - l1 / 2);
    score += histSim * 0.65;
    if (histSim > 0.7) reasons.push('similar tonal byte distribution');
  } else if (metaA.mimetype && metaB.mimetype && metaA.mimetype === metaB.mimetype) {
    score += 0.2;
  }

  return {
    score: Number(Math.min(0.95, score).toFixed(2)),
    reason: reasons.length ? `Visual characteristics match (${reasons.join(', ')})` : 'Low image feature similarity',
  };
}

/**
 * Duplicate Detection Engine:
 * Compares location, category, description text, and image characteristics against active reports.
 * Never auto-merges uncertain matches; attaches suggestions for admin review.
 */
export async function detectPotentialDuplicates(newReport, existingReports) {
  const candidates = [];

  for (const existing of existingReports) {
    if (existing.reportId === newReport.reportId) continue;
    if (existing.status === 'Rejected') continue;

    const distanceMeters = haversineDistanceMeters(
      newReport.latitude,
      newReport.longitude,
      existing.latitude,
      existing.longitude
    );

    // Filter out distant reports (> 600m) unless text is near-identical
    const textScore = computeTextSimilarity(
      `${newReport.title} ${newReport.description}`,
      `${existing.title} ${existing.description}`
    );

    if (distanceMeters > 600 && textScore < 0.55) continue;

    let locationScore = 0;
    if (distanceMeters <= 40) locationScore = 1.0;
    else if (distanceMeters <= 120) locationScore = 0.85;
    else if (distanceMeters <= 250) locationScore = 0.65;
    else if (distanceMeters <= 450) locationScore = 0.4;
    else locationScore = 0.15;

    const categoryScore = existing.category === newReport.category ? 1.0 : 0.15;
    const imageComparison = computeImageSimilarity(newReport.imageMeta, existing.imageMeta);

    const hasImages = Boolean(newReport.imageMeta && existing.imageMeta);
    const overallScore = hasImages
      ? Number(
          (
            0.38 * locationScore +
            0.22 * categoryScore +
            0.28 * textScore +
            0.12 * imageComparison.score
          ).toFixed(2)
        )
      : Number((0.42 * locationScore + 0.25 * categoryScore + 0.33 * textScore).toFixed(2));

    if (overallScore >= 0.46) {
      const matchConfidence =
        overallScore >= 0.78 ? 'High' : overallScore >= 0.6 ? 'Medium' : 'Low';

      candidates.push({
        targetReportId: existing.reportId,
        targetTitle: existing.title,
        targetStatus: existing.status,
        targetCategory: existing.category,
        targetDuplicateGroupId: existing.duplicateGroupId || existing.reportId,
        distanceMeters,
        locationScore,
        categoryScore,
        textScore,
        imageScore: imageComparison.score,
        imageReason: imageComparison.reason,
        overallScore,
        matchConfidence,
        reviewStatus: 'Pending Admin Review',
      });
    }
  }

  candidates.sort((a, b) => b.overallScore - a.overallScore);
  const topCandidates = candidates.slice(0, 3);

  // Run AI/fallback duplicate assistance on the strongest candidate if present
  if (topCandidates.length > 0) {
    const topTarget = existingReports.find((r) => r.reportId === topCandidates[0].targetReportId);
    if (topTarget) {
      const aiAssist = await assistDuplicateAssessment(newReport, {
        ...topTarget,
        ...topCandidates[0],
      });
      topCandidates[0].aiAssessment = aiAssist;
    }
  }

  return topCandidates;
}
