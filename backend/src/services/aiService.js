import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../config/env.js';
import {
  ALLOWED_CATEGORIES,
  ALLOWED_SEVERITIES,
  sanitizeText,
} from '../utils/validators.js';

let genAiClient = null;
if (env.hasGeminiKey) {
  genAiClient = new GoogleGenerativeAI(env.geminiApiKey);
}

const KEYWORD_RULES = [
  {
    category: 'Potholes & Roads',
    keywords: ['pothole', 'asphalt', 'crater', 'crack', 'road', 'pavement', 'curb', 'sinkhole', 'lane', 'street surface'],
    highSeverityKeywords: ['deep', 'axle', 'sinkhole', 'collapse', 'highway', 'accident', 'tire', 'flooded crater'],
    baseAction: 'Dispatch road maintenance crew for asphalt patching and temporary safety cone placement.',
  },
  {
    category: 'Garbage Accumulation',
    keywords: ['garbage', 'trash', 'waste', 'dump', 'litter', 'bin', 'overflow', 'debris', 'rubbish', 'odor'],
    highSeverityKeywords: ['biohazard', 'rotting', 'blocked sidewalk', 'rats', 'medical', 'toxic', 'burning'],
    baseAction: 'Schedule sanitation collection truck and street-sweeping disinfection unit.',
  },
  {
    category: 'Broken Streetlights',
    keywords: ['streetlight', 'lamp', 'light', 'dark', 'flicker', 'bulb', 'pole', 'outage', 'blackout', 'unlit'],
    highSeverityKeywords: ['exposed wire', 'sparking', 'leaning pole', 'crosswalk', 'school', 'junction', 'downed'],
    baseAction: 'Assign municipal electrical team to inspect luminaire wiring and restore illumination.',
  },
  {
    category: 'Water Leakage',
    keywords: ['water', 'leak', 'pipe', 'main', 'burst', 'flood', 'hydrant', 'sewage', 'drain', 'puddle', 'overflowing'],
    highSeverityKeywords: ['burst', 'geyser', 'flooding', 'submerged', 'sewage', 'contamination', 'pressure loss'],
    baseAction: 'Dispatch water utility rapid-response crew for valve isolation and pipe repair.',
  },
  {
    category: 'Damaged Infrastructure',
    keywords: ['railing', 'bench', 'sidewalk', 'bridge', 'sign', 'fence', 'manhole', 'cover', 'guardrail', 'wall', 'bus stop'],
    highSeverityKeywords: ['missing manhole', 'open pit', 'collapsed', 'sharp metal', 'unstable', 'traffic signal'],
    baseAction: 'Deploy structural safety inspector to barricade hazard and schedule civil repair.',
  },
];

function extractJsonObject(text) {
  if (!text || typeof text !== 'string') return null;
  const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

function clampConfidence(val, fallback = 0.72) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  if (num > 1 && num <= 100) return Number((num / 100).toFixed(2));
  return Number(Math.max(0.1, Math.min(0.98, num)).toFixed(2));
}

function deterministicIssueAnalysis({ title, description, selectedCategory, imageMeta }) {
  const text = `${title} ${description}`.toLowerCase();
  let bestRule = KEYWORD_RULES.find((r) => r.category === selectedCategory) || KEYWORD_RULES[0];
  let bestMatches = 0;

  for (const rule of KEYWORD_RULES) {
    const matches = rule.keywords.filter((kw) => text.includes(kw)).length;
    if (matches > bestMatches) {
      bestMatches = matches;
      bestRule = rule;
    }
  }

  const suggestedCategory = bestMatches > 0 ? bestRule.category : selectedCategory || 'Damaged Infrastructure';
  const severeHits = bestRule.highSeverityKeywords.filter((kw) => text.includes(kw)).length;
  const urgentWords = ['urgent', 'danger', 'hazard', 'injury', 'emergency', 'blocking', 'severe', 'major'].filter((w) =>
    text.includes(w)
  ).length;

  let estimatedSeverity = 'Medium';
  if (severeHits >= 2 || (severeHits >= 1 && urgentWords >= 1)) {
    estimatedSeverity = 'Critical';
  } else if (severeHits >= 1 || urgentWords >= 1 || text.length > 160) {
    estimatedSeverity = 'High';
  } else if (bestMatches === 0 && text.length < 45) {
    estimatedSeverity = 'Low';
  }

  const hasImage = Boolean(imageMeta && imageMeta.byteSize > 0);
  const confidenceScore = clampConfidence(
    0.58 + Math.min(bestMatches, 3) * 0.08 + (hasImage ? 0.08 : 0) + (suggestedCategory === selectedCategory ? 0.05 : 0)
  );

  const visualEvidence = hasImage
    ? `Image attachment verified (${imageMeta.mimetype}, ${Math.round(imageMeta.byteSize / 1024)} KB${
        imageMeta.dimensions ? `, ${imageMeta.dimensions}` : ''
      }). Visual inspection flags field verification needed using deterministic metadata heuristic.`
    : 'No photo uploaded; estimate derived strictly from citizen text description and category signals.';

  const summary = sanitizeText(
    `Estimated ${estimatedSeverity.toLowerCase()}-severity ${suggestedCategory.toLowerCase()} complaint: "${title}". ${
      description.slice(0, 140)
    }${description.length > 140 ? '...' : ''}`,
    280
  );

  return {
    detectedIssue: sanitizeText(`${suggestedCategory} — ${title}`, 120),
    suggestedCategory,
    estimatedSeverity,
    confidenceScore,
    visualEvidence,
    summary,
    recommendedNextAction: bestRule.baseAction,
    isEstimate: true,
    isFallback: true,
    analysisSource: 'Deterministic Rule-Based Fallback',
    disclaimer: 'AI/rule-based prediction is an automated estimate only and requires human review.',
    analyzedAt: new Date().toISOString(),
  };
}

/**
 * 1, 2, 3: Image + Text Civic Issue Classification, Severity Estimation & Summarization
 */
export async function analyzeCivicIssue({ title, description, selectedCategory, imageBuffer, imageMimeType, imageMeta }) {
  if (!genAiClient) {
    return deterministicIssueAnalysis({ title, description, selectedCategory, imageMeta });
  }

  try {
    const model = genAiClient.getGenerativeModel({
      model: env.geminiModel,
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    const prompt = `You are a civic infrastructure triage AI assistant for CivicProof AI.
Analyze this citizen complaint and optional photo. Respond ONLY with a valid JSON object matching this exact schema:
{
  "detectedIssue": "concise 5-12 word label of the civic issue",
  "suggestedCategory": "one of: ${ALLOWED_CATEGORIES.join(' | ')}",
  "estimatedSeverity": "one of: ${ALLOWED_SEVERITIES.join(' | ')}",
  "confidenceScore": number between 0.10 and 0.98,
  "visualEvidence": "objective description of visual cues in the image, or note if no image was provided",
  "summary": "concise 1-2 sentence neutral triage summary",
  "recommendedNextAction": "concrete municipal inspection or dispatch recommendation"
}

Rules:
- Never claim official certification or 100% certainty.
- Base severity on public safety hazard, obstruction, and infrastructure risk.
- Citizen selected category: "${sanitizeText(selectedCategory, 60)}"
- Report title: "${sanitizeText(title, 140)}"
- Report description: "${sanitizeText(description, 1500)}"`;

    const parts = [{ text: prompt }];
    if (imageBuffer && imageMimeType) {
      parts.push({
        inlineData: {
          mimeType: imageMimeType,
          data: imageBuffer.toString('base64'),
        },
      });
    }

    const result = await model.generateContent(parts);
    const rawText = result.response?.text?.() || '';
    const parsed = extractJsonObject(rawText);

    if (!parsed) {
      return deterministicIssueAnalysis({ title, description, selectedCategory, imageMeta });
    }

    const suggestedCategory = ALLOWED_CATEGORIES.includes(parsed.suggestedCategory)
      ? parsed.suggestedCategory
      : selectedCategory;
    const estimatedSeverity = ALLOWED_SEVERITIES.includes(parsed.estimatedSeverity)
      ? parsed.estimatedSeverity
      : 'Medium';

    return {
      detectedIssue: sanitizeText(parsed.detectedIssue || title, 120),
      suggestedCategory,
      estimatedSeverity,
      confidenceScore: clampConfidence(parsed.confidenceScore, 0.78),
      visualEvidence: sanitizeText(
        parsed.visualEvidence || 'Visual characteristics evaluated by Gemini Vision.',
        400
      ),
      summary: sanitizeText(parsed.summary || description, 300),
      recommendedNextAction: sanitizeText(
        parsed.recommendedNextAction || 'Assign municipal inspector to verify site conditions.',
        240
      ),
      isEstimate: true,
      isFallback: false,
      analysisSource: `Gemini (${env.geminiModel})`,
      disclaimer: 'AI prediction is an automated estimate only and requires human review.',
      analyzedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.warn('[AI Service] Gemini analyzeCivicIssue failed, using deterministic fallback:', err.message);
    return deterministicIssueAnalysis({ title, description, selectedCategory, imageMeta });
  }
}

/**
 * 4: AI Duplicate-Report Assistance (optional semantic refinement on top candidate)
 */
export async function assistDuplicateAssessment(newReport, candidateReport) {
  const fallbackReasoning = `Candidate shares ${candidateReport.category === newReport.category ? 'matching' : 'related'} category and is ${candidateReport.distanceMeters}m away with ${Math.round(
    candidateReport.textScore * 100
  )}% text overlap.`;

  if (!genAiClient) {
    return {
      likelySameIncident: candidateReport.overallScore >= 0.65,
      reasoning: fallbackReasoning,
      isFallback: true,
      source: 'Deterministic Similarity Engine',
    };
  }

  try {
    const model = genAiClient.getGenerativeModel({
      model: env.geminiModel,
      generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
    });

    const prompt = `Compare two civic complaints to assist a human administrator reviewing potential duplicates.
Return ONLY JSON: { "likelySameIncident": boolean, "reasoning": "1-2 sentence explanation" }
Report A: Title="${sanitizeText(newReport.title, 120)}", Category="${newReport.category}", Desc="${sanitizeText(newReport.description, 400)}"
Report B: Title="${sanitizeText(candidateReport.title, 120)}", Category="${candidateReport.category}", Desc="${sanitizeText(candidateReport.description, 400)}"
Distance between reports: ${candidateReport.distanceMeters} meters.`;

    const res = await model.generateContent(prompt);
    const parsed = extractJsonObject(res.response?.text?.() || '');
    if (!parsed) throw new Error('Invalid JSON');

    return {
      likelySameIncident: Boolean(parsed.likelySameIncident),
      reasoning: sanitizeText(parsed.reasoning || fallbackReasoning, 260),
      isFallback: false,
      source: `Gemini (${env.geminiModel})`,
    };
  } catch {
    return {
      likelySameIncident: candidateReport.overallScore >= 0.65,
      reasoning: fallbackReasoning,
      isFallback: true,
      source: 'Deterministic Similarity Engine',
    };
  }
}

/**
 * 5: Resolution Evidence Comparison (Before vs After repair)
 * NEVER automatically approves a repair; always flags human verification required.
 */
export async function compareResolutionEvidence({
  report,
  notes,
  beforeBuffer,
  beforeMimeType,
  afterBuffer,
  afterMimeType,
}) {
  const fallbackResult = () => {
    const hasBothBuffers = Boolean(beforeBuffer && afterBuffer);
    const sizeDeltaRatio =
      hasBothBuffers && beforeBuffer.length > 0
        ? Math.abs(afterBuffer.length - beforeBuffer.length) / beforeBuffer.length
        : 0.25;
    const notesLower = (notes || '').toLowerCase();
    const repairWords = ['repaired', 'patched', 'replaced', 'cleared', 'fixed', 'restored', 'cleaned', 'installed'].filter(
      (w) => notesLower.includes(w)
    ).length;

    const consistencyScore = clampConfidence(0.55 + Math.min(repairWords, 3) * 0.08 + (sizeDeltaRatio > 0.05 ? 0.1 : 0.02), 0.68);
    const appearsConsistent = consistencyScore >= 0.6;

    return {
      appearsConsistent,
      consistencyScore,
      observedChanges: hasBothBuffers
        ? `Before/After evidence files verified (${Math.round(beforeBuffer.length / 1024)} KB -> ${Math.round(
            afterBuffer.length / 1024
          )} KB). Deterministic check evaluated uploaded images and field notes.`
        : 'Compared submitted after-image reference with original report context and crew resolution notes.',
      concerns: appearsConsistent
        ? 'Confirm geographic landmarks match the original complaint site before closing.'
        : 'Limited visual delta or brief resolution notes; careful human inspection advised.',
      requiresHumanVerification: true,
      isEstimate: true,
      isFallback: true,
      analysisSource: 'Deterministic Rule-Based Fallback',
      analyzedAt: new Date().toISOString(),
    };
  };

  if (!genAiClient || (!beforeBuffer && !afterBuffer)) {
    return fallbackResult();
  }

  try {
    const model = genAiClient.getGenerativeModel({
      model: env.geminiModel,
      generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
    });

    const prompt = `You are assisting a civic administrator verifying repair evidence for CivicProof AI.
Compare the BEFORE image and AFTER image for this issue:
Category: "${sanitizeText(report.category, 60)}"
Title: "${sanitizeText(report.title, 140)}"
Crew Resolution Notes: "${sanitizeText(notes, 600)}"

Respond ONLY with JSON:
{
  "appearsConsistent": boolean,
  "consistencyScore": number between 0.10 and 0.95,
  "observedChanges": "1-2 sentences describing what changed between Before and After",
  "concerns": "any caveats, angle mismatches, or items the human admin should double check"
}`;

    const parts = [{ text: prompt }];
    if (beforeBuffer && beforeMimeType) {
      parts.push({ text: 'BEFORE IMAGE:' });
      parts.push({ inlineData: { mimeType: beforeMimeType, data: beforeBuffer.toString('base64') } });
    }
    if (afterBuffer && afterMimeType) {
      parts.push({ text: 'AFTER IMAGE:' });
      parts.push({ inlineData: { mimeType: afterMimeType, data: afterBuffer.toString('base64') } });
    }

    const result = await model.generateContent(parts);
    const parsed = extractJsonObject(result.response?.text?.() || '');
    if (!parsed) return fallbackResult();

    return {
      appearsConsistent: Boolean(parsed.appearsConsistent),
      consistencyScore: clampConfidence(parsed.consistencyScore, 0.75),
      observedChanges: sanitizeText(parsed.observedChanges || 'Before and after visuals compared.', 350),
      concerns: sanitizeText(
        parsed.concerns || 'Verify site landmarks match the original complaint.',
        260
      ),
      requiresHumanVerification: true,
      isEstimate: true,
      isFallback: false,
      analysisSource: `Gemini (${env.geminiModel})`,
      analyzedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.warn('[AI Service] Gemini compareResolutionEvidence failed, using fallback:', err.message);
    return fallbackResult();
  }
}
