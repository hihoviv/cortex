import type { Evidence, MisconceptionFinding, MisconceptionStatus } from '../types';
import { misconceptionById } from '../data/misconceptions';

/**
 * Misconception detection
 * -----------------------
 * Every question records which misconceptions it gave the student an
 * *opportunity* to show (a distractor or a characteristic numeric answer).
 * For each misconception we count opportunities and occurrences in time order.
 *
 *  single     – shown once: treated as a possible slip, not a pattern.
 *  recurring  – shown on ≥ 2 different questions (and in ≥ 34 % of opportunities):
 *               a tentative pattern worth addressing.
 *  resolving  – recurring, followed by ≥ 1 correct answer on an opportunity item.
 *  resolved   – followed by ≥ RESOLVE_STREAK consecutive correct answers on
 *               opportunity items (2 for a single slip).
 *
 * These are educational observations from answer patterns — not diagnoses.
 */
export const MISCONCEPTION_PARAMS = {
  recurringMinQuestions: 2,
  recurringMinRate: 0.34,
  resolveStreak: 3,
  singleResolveStreak: 2,
};

export function detectMisconceptions(evidence: Evidence[]): MisconceptionFinding[] {
  const sorted = [...evidence].sort((a, b) => a.ts - b.ts);
  const map = new Map<string, MisconceptionFinding & { questions: Set<string> }>();

  for (const e of sorted) {
    for (const mid of e.opportunities) {
      let f = map.get(mid);
      const isOccurrence = e.misconceptionId === mid;
      if (!f) {
        // Opportunities before the first occurrence are tracked too, so rates are honest.
        f = {
          misconceptionId: mid,
          conceptId: misconceptionById[mid]?.conceptId ?? e.conceptId,
          occurrences: [],
          opportunities: 0,
          correctSinceLast: 0,
          status: 'single',
          firstSeen: isOccurrence ? e.ts : 0,
          lastSeen: isOccurrence ? e.ts : 0,
          distinctQuestions: 0,
          questions: new Set(),
        };
        map.set(mid, f);
      }
      f.opportunities += 1;
      if (isOccurrence) {
        if (f.occurrences.length === 0) f.firstSeen = e.ts;
        f.occurrences.push(e);
        f.questions.add(e.questionId);
        f.lastSeen = e.ts;
        f.correctSinceLast = 0;
      } else if (f.occurrences.length > 0) {
        if (e.correct) f.correctSinceLast += 1;
        else f.correctSinceLast = 0; // a different error interrupts the streak
      }
    }
  }

  const out: MisconceptionFinding[] = [];
  for (const f of map.values()) {
    if (f.occurrences.length === 0) continue;
    f.distinctQuestions = f.questions.size;
    f.status = statusFor(f);
    const { questions: _q, ...rest } = f;
    void _q;
    out.push(rest);
  }
  return out.sort((a, b) => b.lastSeen - a.lastSeen);
}

function statusFor(f: { occurrences: Evidence[]; opportunities: number; correctSinceLast: number; questions: Set<string> }): MisconceptionStatus {
  const P = MISCONCEPTION_PARAMS;
  const rate = f.occurrences.length / Math.max(1, f.opportunities);
  const recurring = f.questions.size >= P.recurringMinQuestions && rate >= P.recurringMinRate;
  if (!recurring) {
    return f.correctSinceLast >= P.singleResolveStreak ? 'resolved' : 'single';
  }
  if (f.correctSinceLast >= P.resolveStreak) return 'resolved';
  if (f.correctSinceLast >= 1) return 'resolving';
  return 'recurring';
}

/** Concepts with an unresolved recurring misconception (used to flag graph nodes). */
export function activeMisconceptionConcepts(findings: MisconceptionFinding[]): Set<string> {
  return new Set(findings.filter((f) => f.status === 'recurring').map((f) => f.conceptId));
}

export const FINDING_LABEL: Record<MisconceptionStatus, string> = {
  single: 'Single slip',
  recurring: 'Recurring pattern',
  resolving: 'Improving',
  resolved: 'Resolved',
};
