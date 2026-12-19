import type { Evidence, MasteryRecord, MasteryStatus } from '../types';

/**
 * CORTEX mastery model
 * --------------------
 * Each concept keeps a Beta(α, β) belief about the student's probability of
 * answering a typical item on it correctly.
 *
 *  • Prior: α₀ = 1.5·prior, β₀ = 1.5·(1 − prior). The prior comes from the
 *    student's self-reported familiarity, and is worth about 1.5 answers.
 *  • Each answer adds a *weight* to α (correct) or β (incorrect). The weight
 *    depends on item difficulty, hints used, confidence, and the activity type.
 *  • Before each new answer, older evidence is decayed by RECENCY so recent
 *    performance counts more and the model can notice improvement.
 *  • The estimate p = α / (α + β). Uncertainty comes from the Beta variance.
 *  • "Mastered" requires p ≥ 0.80, the lower bound (p − 1 s.d.) ≥ 0.60, and
 *    at least four answers — one lucky answer is never enough.
 *  • A forgetting curve (stability in days) lowers the effective estimate as
 *    time passes; successful spaced reviews increase stability.
 */
export const MASTERY_PARAMS = {
  priorStrength: 1.5,
  familiarityPrior: [0.2, 0.35, 0.5] as const,
  recency: 0.92,
  correctWeightByDifficulty: { 1: 0.7, 2: 1.0, 3: 1.3 } as Record<number, number>,
  wrongWeightByDifficulty: { 1: 1.3, 2: 1.0, 3: 0.7 } as Record<number, number>,
  hintPenalty: 0.3,
  minHintFactor: 0.3,
  correctConfidence: { 1: 0.5, 2: 0.85, 3: 1.0 } as Record<number, number>,
  wrongConfidence: { 1: 0.8, 2: 1.0, 3: 1.3 } as Record<number, number>,
  sourceWeight: { diagnostic: 1.0, practice: 1.0, lesson: 0.8, review: 1.1 } as Record<string, number>,
  masteredMean: 0.8,
  masteredLowerBound: 0.6,
  minEvidence: 4,
  practicingThreshold: 0.6,
  z: 1.0,
  initialStabilityDays: 2,
  maxStabilityDays: 60,
  reviewRetentionThreshold: 0.7,
} as const;

const DAY = 86_400_000;

export interface EvidenceWeight {
  weight: number;
  parts: string[];
}

/** Weight a single answer contributes, with a human-readable breakdown. */
export function evidenceWeight(e: Pick<Evidence, 'correct' | 'difficulty' | 'hintsUsed' | 'confidence' | 'source'>): EvidenceWeight {
  const P = MASTERY_PARAMS;
  const parts: string[] = [];
  let w = 1;
  if (e.correct) {
    const d = P.correctWeightByDifficulty[e.difficulty] ?? 1;
    w *= d;
    parts.push(`difficulty ${e.difficulty} ×${d}`);
    if (e.hintsUsed > 0) {
      const h = Math.max(P.minHintFactor, 1 - P.hintPenalty * e.hintsUsed);
      w *= h;
      parts.push(`${e.hintsUsed} hint${e.hintsUsed > 1 ? 's' : ''} ×${h.toFixed(2)}`);
    }
    const c = P.correctConfidence[e.confidence] ?? 1;
    if (c !== 1) parts.push(`${e.confidence === 1 ? 'guessing' : 'somewhat sure'} ×${c}`);
    w *= c;
  } else {
    const d = P.wrongWeightByDifficulty[e.difficulty] ?? 1;
    w *= d;
    parts.push(`difficulty ${e.difficulty} ×${d}`);
    const c = P.wrongConfidence[e.confidence] ?? 1;
    if (c !== 1) parts.push(`${e.confidence === 3 ? 'confident error' : 'was guessing'} ×${c}`);
    w *= c;
  }
  const s = P.sourceWeight[e.source] ?? 1;
  if (s !== 1) parts.push(`${e.source} ×${s}`);
  w *= s;
  return { weight: w, parts };
}

export function betaStats(alpha: number, beta: number) {
  const n = alpha + beta;
  const mean = alpha / n;
  const sd = Math.sqrt((alpha * beta) / (n * n * (n + 1)));
  const z = MASTERY_PARAMS.z;
  return { mean, sd, lower: Math.max(0, mean - z * sd), upper: Math.min(1, mean + z * sd) };
}

/** Retention (0–1) after `days` given a stability in days (≈0.7 at days = stability). */
export function retention(days: number, stabilityDays: number): number {
  if (days <= 0) return 1;
  return Math.pow(MASTERY_PARAMS.reviewRetentionThreshold, days / stabilityDays);
}

interface ConceptState {
  alpha: number;
  beta: number;
  alpha0: number;
  beta0: number;
  count: number;
  correct: number;
  lastTs?: number;
  stability: number;
  history: { ts: number; p: number }[];
  trace: string[];
}

export function initialState(prior: number): ConceptState {
  const k = MASTERY_PARAMS.priorStrength;
  return {
    alpha: prior * k,
    beta: (1 - prior) * k,
    alpha0: prior * k,
    beta0: (1 - prior) * k,
    count: 0,
    correct: 0,
    stability: MASTERY_PARAMS.initialStabilityDays,
    history: [],
    trace: [],
  };
}

/** Apply one answer to a concept state (pure). */
export function applyEvidence(s: ConceptState, e: Evidence): ConceptState {
  const P = MASTERY_PARAMS;
  // Decay previous evidence toward the prior.
  const alpha = s.alpha0 + (s.alpha - s.alpha0) * P.recency;
  const beta = s.beta0 + (s.beta - s.beta0) * P.recency;
  const { weight, parts } = evidenceWeight(e);
  const before = betaStats(s.alpha, s.beta).mean;
  const next: ConceptState = {
    ...s,
    alpha: alpha + (e.correct ? weight : 0),
    beta: beta + (e.correct ? 0 : weight),
    count: s.count + 1,
    correct: s.correct + (e.correct ? 1 : 0),
    lastTs: e.ts,
  };
  // Stability update: a correct answer after a meaningful gap strengthens memory.
  if (s.lastTs !== undefined) {
    const gapDays = (e.ts - s.lastTs) / DAY;
    if (e.correct && gapDays >= s.stability * 0.5) next.stability = Math.min(P.maxStabilityDays, s.stability * 2);
    else if (e.correct) next.stability = Math.min(P.maxStabilityDays, s.stability * 1.15);
    else next.stability = Math.max(1, s.stability * 0.5);
  }
  const after = betaStats(next.alpha, next.beta).mean;
  next.history = [...s.history, { ts: e.ts, p: after }];
  const verdict = e.correct ? 'Correct' : 'Incorrect';
  next.trace = [
    ...s.trace.slice(-7),
    `${verdict} (${e.source}, weight ${weight.toFixed(2)}: ${parts.join(', ')}) → ${Math.round(before * 100)}% → ${Math.round(after * 100)}%`,
  ];
  return next;
}

export function classify(
  s: ConceptState,
  now: number,
  hasActiveMisconception: boolean,
): { status: MasteryStatus; p: number; effective: number; lower: number } {
  const P = MASTERY_PARAMS;
  const { mean, lower } = betaStats(s.alpha, s.beta);
  if (s.count === 0) return { status: 'not-started', p: mean, effective: mean, lower };
  const days = s.lastTs !== undefined ? (now - s.lastTs) / DAY : 0;
  const r = retention(days, s.stability);
  const effective = mean * (0.5 + 0.5 * r);
  let status: MasteryStatus;
  if (hasActiveMisconception) status = 'misconception';
  else if (mean >= P.masteredMean && lower >= P.masteredLowerBound && s.count >= P.minEvidence) status = 'mastered';
  else if (mean >= P.practicingThreshold) status = 'practicing';
  else status = 'developing';
  if ((status === 'mastered' || status === 'practicing') && r < P.reviewRetentionThreshold) status = 'needs-review';
  return { status, p: mean, effective, lower };
}

export interface MasteryInput {
  evidence: Evidence[];
  conceptIds: string[];
  priors: Record<string, number>;
  now: number;
  activeMisconceptionConcepts?: Set<string>;
}

/** Replays all evidence (sorted by time) into a mastery record for each concept. */
export function computeMastery(input: MasteryInput): Record<string, MasteryRecord & { lower: number }> {
  const states: Record<string, ConceptState> = {};
  for (const id of input.conceptIds) states[id] = initialState(input.priors[id] ?? MASTERY_PARAMS.familiarityPrior[0]);
  const sorted = [...input.evidence].sort((a, b) => a.ts - b.ts);
  for (const e of sorted) {
    if (!states[e.conceptId]) states[e.conceptId] = initialState(input.priors[e.conceptId] ?? MASTERY_PARAMS.familiarityPrior[0]);
    states[e.conceptId] = applyEvidence(states[e.conceptId], e);
  }
  const out: Record<string, MasteryRecord & { lower: number }> = {};
  for (const [id, s] of Object.entries(states)) {
    const c = classify(s, input.now, input.activeMisconceptionConcepts?.has(id) ?? false);
    out[id] = {
      conceptId: id,
      p: c.p,
      effective: c.effective,
      lower: c.lower,
      evidenceCount: s.count,
      correctCount: s.correct,
      lastTs: s.lastTs,
      stabilityDays: s.stability,
      status: c.status,
      history: s.history,
      trace: s.trace,
    };
  }
  return out;
}

export const STATUS_LABEL: Record<MasteryStatus, string> = {
  'not-started': 'Not started',
  developing: 'Developing',
  practicing: 'Practicing',
  mastered: 'Mastered',
  'needs-review': 'Needs review',
  misconception: 'Misconception',
};
