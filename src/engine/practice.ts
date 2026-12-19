import type { Evidence, MasteryRecord, MisconceptionFinding, Question } from '../types';
import { conceptById, questionOpportunities, questions, questionsByConcept } from '../data';

/**
 * Practice selection with transparent adaptive difficulty.
 *
 *   target difficulty = 1 if estimate < 0.40, 2 if < 0.70, else 3
 *   then within a session: two correct in a row → +1, any miss → −1
 *
 * The selector always returns the reason it picked the item.
 */
export type PracticeMode = 'targeted' | 'mixed' | 'misconception' | 'exam' | 'spaced' | 'confidence';

export const PRACTICE_MODES: { id: PracticeMode; title: string; description: string }[] = [
  { id: 'targeted', title: 'Targeted practice', description: 'One concept, difficulty adapted to your current estimate.' },
  { id: 'mixed', title: 'Mixed review', description: 'Interleaves concepts you have started, weighted toward weaker ones.' },
  { id: 'misconception', title: 'Misconception correction', description: 'Items that specifically test a pattern CORTEX has noticed.' },
  { id: 'exam', title: 'Exam preparation', description: 'Standard and stretch items across your goal concepts. Feedback is held until the end.' },
  { id: 'spaced', title: 'Spaced repetition', description: 'Concepts whose estimated retention has faded the most.' },
  { id: 'confidence', title: 'Confidence building', description: 'Foundational items on concepts that are nearly there.' },
];

export interface SessionAnswer {
  questionId: string;
  correct: boolean;
}

export interface PracticeContext {
  mode: PracticeMode;
  conceptId?: string;
  misconceptionId?: string;
  mastery: Record<string, MasteryRecord>;
  findings: MisconceptionFinding[];
  goals: string[];
  subjects: string[];
  session: SessionAnswer[];
  recentEvidence: Evidence[];
  now: number;
  rng?: () => number;
}

export function baseDifficulty(p: number): 1 | 2 | 3 {
  return p < 0.4 ? 1 : p < 0.7 ? 2 : 3;
}

export function adaptDifficulty(base: 1 | 2 | 3, session: SessionAnswer[]): { level: 1 | 2 | 3; note: string } {
  const last = session.slice(-2);
  if (last.length && !last[last.length - 1].correct) {
    const level = Math.max(1, base - 1) as 1 | 2 | 3;
    return { level, note: level < base ? 'You missed the last item, so this one is a step more foundational.' : 'Staying at the foundational level after a miss.' };
  }
  if (last.length === 2 && last.every((a) => a.correct)) {
    const level = Math.min(3, base + 1) as 1 | 2 | 3;
    return { level, note: level > base ? 'Two correct in a row — stepping up the difficulty.' : 'Two correct in a row at the top level.' };
  }
  return { level: base, note: '' };
}

const DAY = 86_400_000;

function pickFrom(pool: Question[], level: number, avoid: Set<string>, rng: () => number): Question | null {
  const fresh = pool.filter((q) => !avoid.has(q.id));
  const use = fresh.length ? fresh : pool;
  if (!use.length) return null;
  const best = Math.min(...use.map((q) => Math.abs(q.difficulty - level)));
  const candidates = use.filter((q) => Math.abs(q.difficulty - level) === best);
  return candidates[Math.floor(rng() * candidates.length)];
}

export function selectPracticeQuestion(ctx: PracticeContext): { question: Question; reason: string } | null {
  const rng = ctx.rng ?? Math.random;
  const avoid = new Set([...ctx.session.map((s) => s.questionId), ...ctx.recentEvidence.slice(-6).map((e) => e.questionId)]);
  const p = (id: string) => ctx.mastery[id]?.p ?? 0.2;
  const inScope = (id: string) => !ctx.subjects.length || ctx.subjects.includes(conceptById[id]?.subject);
  const pct = (x: number) => `${Math.round(x * 100)}%`;

  const forConcept = (cid: string, why: string, forceLevel?: 1 | 2 | 3) => {
    const base = forceLevel ?? baseDifficulty(p(cid));
    const { level, note } = forceLevel ? { level: forceLevel, note: '' } : adaptDifficulty(base, ctx.session);
    const q = pickFrom(questionsByConcept[cid] ?? [], level, avoid, rng);
    if (!q) return null;
    return { question: q, reason: [why, `Difficulty ${q.difficulty} chosen for an estimate of ${pct(p(cid))}.`, note].filter(Boolean).join(' ') };
  };

  switch (ctx.mode) {
    case 'targeted': {
      const cid = ctx.conceptId ?? Object.keys(ctx.mastery).filter(inScope).sort((a, b) => p(a) - p(b))[0];
      return cid ? forConcept(cid, `Targeted practice on ${conceptById[cid].title}.`) : null;
    }
    case 'misconception': {
      const mid = ctx.misconceptionId ?? ctx.findings.find((f) => f.status !== 'resolved')?.misconceptionId;
      if (!mid) return null;
      const pool = questions.filter((q) => questionOpportunities(q).includes(mid));
      const q = pickFrom(pool, 2, avoid, rng);
      return q ? { question: q, reason: 'This item includes an option that reflects the pattern you are working on. Choosing correctly here is evidence it is resolving.' } : null;
    }
    case 'spaced': {
      const due = Object.values(ctx.mastery)
        .filter((m) => m.evidenceCount > 0 && m.lastTs !== undefined && inScope(m.conceptId))
        .map((m) => ({ m, overdue: (ctx.now - m.lastTs!) / DAY / m.stabilityDays }))
        .sort((a, b) => b.overdue - a.overdue);
      const pick = due.find((d) => !(questionsByConcept[d.m.conceptId] ?? []).every((q) => avoid.has(q.id))) ?? due[0];
      if (!pick) return null;
      return forConcept(pick.m.conceptId, `${conceptById[pick.m.conceptId].title} is ${pick.overdue >= 1 ? 'due for review' : 'the next most faded concept'} (last practiced ${Math.round((ctx.now - pick.m.lastTs!) / DAY)} days ago).`);
    }
    case 'confidence': {
      const near = Object.values(ctx.mastery)
        .filter((m) => inScope(m.conceptId) && m.evidenceCount > 0 && m.p >= 0.3 && m.p < 0.8)
        .sort((a, b) => b.p - a.p);
      const pool = near.length ? near : Object.values(ctx.mastery).filter((m) => inScope(m.conceptId) && m.evidenceCount > 0);
      if (!pool.length) return null;
      const m = pool[Math.floor(rng() * Math.min(3, pool.length))];
      const { level } = adaptDifficulty(1, ctx.session);
      return forConcept(m.conceptId, `${conceptById[m.conceptId].title} is close (${pct(m.p)}); a foundational item consolidates it.`, Math.min(level, 2) as 1 | 2);
    }
    case 'exam': {
      const goalSet = ctx.goals.length ? ctx.goals : Object.keys(ctx.mastery).filter(inScope);
      const scope = [...new Set(goalSet.flatMap((g) => [g, ...(conceptById[g]?.prerequisites ?? [])]))].filter((id) => questionsByConcept[id]);
      if (!scope.length) return null;
      const cid = scope[Math.floor(rng() * scope.length)];
      const q = pickFrom(questionsByConcept[cid], rng() < 0.5 ? 2 : 3, avoid, rng);
      return q ? { question: q, reason: `Exam mix: ${conceptById[cid].title}, standard-to-stretch difficulty.` } : null;
    }
    case 'mixed':
    default: {
      const started = Object.values(ctx.mastery).filter((m) => m.evidenceCount > 0 && inScope(m.conceptId));
      const pool = started.length ? started : Object.values(ctx.mastery).filter((m) => inScope(m.conceptId) && conceptById[m.conceptId].prerequisites.length === 0);
      if (!pool.length) return null;
      // Weighted toward weaker concepts: weight = 1.2 − p
      const weights = pool.map((m) => Math.max(0.1, 1.2 - m.p));
      let r = rng() * weights.reduce((a, b) => a + b, 0);
      let idx = 0;
      for (; idx < pool.length - 1; idx++) {
        r -= weights[idx];
        if (r <= 0) break;
      }
      const cid = pool[idx].conceptId;
      return forConcept(cid, `Mixed review picked ${conceptById[cid].title} (weaker concepts come up more often).`);
    }
  }
}

// ── Flashcards (Leitner boxes) ────────────────────────────────────────────
export const LEITNER_INTERVAL_DAYS = [0, 1, 2, 4, 8, 16];

export function reviewFlashcard(box: number, knew: boolean, now: number): { box: number; due: number } {
  const next = knew ? Math.min(5, box + 1) : 1;
  return { box: next, due: now + LEITNER_INTERVAL_DAYS[next] * DAY };
}
