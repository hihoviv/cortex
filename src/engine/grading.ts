import type { Confidence, Evidence, EvidenceSource, Question } from '../types';
import { questionOpportunities } from '../data';
import { uid } from '../lib/id';

export interface GradeResult {
  correct: boolean;
  misconceptionId?: string;
  feedback: string;
}

export function parseNumber(raw: string): number | null {
  const t = raw.trim().replace(/[−–]/g, '-').replace(/,/g, '');
  if (!t) return null;
  const frac = t.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)$/);
  if (frac) {
    const d = Number(frac[2]);
    return d === 0 ? null : Number(frac[1]) / d;
  }
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function gradeResponse(q: Question, response: string): GradeResult {
  if (q.type === 'numeric') {
    const value = parseNumber(response);
    if (value === null) return { correct: false, feedback: 'That is not a number we can read. Try a value like 12, -3.5, or 2/3.' };
    const tol = q.tolerance ?? 0.001;
    if (Math.abs(value - Number(q.answer)) <= tol) return { correct: true, feedback: q.explanation };
    const hit = q.numericMisconceptions?.find((m) => Math.abs(value - m.value) <= Math.max(tol, 0.01));
    if (hit) return { correct: false, misconceptionId: hit.misconceptionId, feedback: hit.rationale };
    return { correct: false, feedback: q.explanation };
  }
  const choice = q.choices?.find((c) => c.id === response);
  if (!choice) return { correct: false, feedback: 'Choose an option.' };
  const correct = choice.id === q.answer;
  return { correct, misconceptionId: correct ? undefined : choice.misconceptionId, feedback: choice.rationale };
}

export function makeEvidence(
  q: Question,
  response: string,
  grade: GradeResult,
  opts: { confidence: Confidence; hintsUsed: number; source: EvidenceSource; ts: number; sessionId?: string },
): Evidence {
  return {
    id: uid('ev'),
    ts: opts.ts,
    questionId: q.id,
    conceptId: q.conceptId,
    correct: grade.correct,
    confidence: opts.confidence,
    hintsUsed: opts.hintsUsed,
    difficulty: q.difficulty,
    source: opts.source,
    response,
    misconceptionId: grade.misconceptionId,
    opportunities: questionOpportunities(q),
    sessionId: opts.sessionId,
  };
}
