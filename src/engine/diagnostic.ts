import type { Confidence, DiagnosticResponse, Question, SubjectId } from '../types';
import { conceptById, concepts, misconceptionById, questionOpportunities, questionsByConcept, questions } from '../data';
import { ancestors } from './graph';
import { gradeResponse, type GradeResult } from './grading';

/**
 * Adaptive diagnostic
 * -------------------
 * The diagnostic starts at the target concepts and drills *down* the
 * prerequisite graph only where it finds trouble:
 *
 *   • wrong answer        → probe each direct prerequisite not yet checked
 *   • matched misconception → ask a second item that offers the same
 *                             misconception, to separate a slip from a pattern
 *   • correct but guessing → ask a second item on the same concept
 *   • correct and confident on a target → one stretch item to confirm
 *
 * Every question is chosen for a stated reason, and the reasons are shown to
 * the student in the results so they can see how conclusions were reached.
 */

export interface DiagnosticPreset {
  id: string;
  title: string;
  subject: SubjectId;
  focus: string[];
  description: string;
}

export const DIAGNOSTIC_PRESETS: DiagnosticPreset[] = [
  { id: 'similarity', title: 'Similarity readiness', subject: 'geometry', focus: ['geo-similarity'], description: 'Checks triangle similarity and drills into proportions, dilations, and angle facts if needed.' },
  { id: 'parallel', title: 'Angles & parallel lines', subject: 'geometry', focus: ['geo-parallel', 'geo-triangle-angles'], description: 'Angle pairs formed by transversals and triangle angle relationships.' },
  { id: 'congruence', title: 'Congruence & logic', subject: 'geometry', focus: ['geo-congruence'], description: 'Congruence criteria, including the SSA trap, and conditional reasoning.' },
  { id: 'coordinate', title: 'Coordinate geometry', subject: 'geometry', focus: ['geo-coordinate', 'geo-transformations'], description: 'Distance, midpoint, perpendicular slopes, and transformations.' },
  { id: 'linear', title: 'Linear functions readiness', subject: 'algebra', focus: ['alg-slope-intercept'], description: 'Slope-intercept form, drilling into slope, proportional relationships, and equations.' },
  { id: 'proportional', title: 'Proportional reasoning', subject: 'algebra', focus: ['alg-proportions', 'alg-proportional'], description: 'Ratios, proportions, and constant of proportionality.' },
  { id: 'equations', title: 'Equations & inequalities', subject: 'algebra', focus: ['alg-inequalities'], description: 'Solving equations and inequalities, distributive property, and expressions.' },
  { id: 'ww1', title: 'Causes of World War I', subject: 'history', focus: ['hist-ww1-causes', 'hist-ww1-consequences'], description: 'Causation, consequences, and the road to 1914.' },
  { id: 'sources', title: 'Historical thinking', subject: 'history', focus: ['hist-causation', 'hist-sources'], description: 'Causation vs. correlation and evaluating sources.' },
];

export interface ProbeTask {
  conceptId: string;
  reason: string;
  misconceptionId?: string;
  preferHarder?: boolean;
}

export interface DiagnosticState {
  subject: SubjectId;
  focus: string[];
  maxQuestions: number;
  minQuestions: number;
  queue: ProbeTask[];
  asked: string[];
  responses: DiagnosticResponse[];
  probed: Record<string, { asked: number; correct: number }>;
  misconceptionChecks: Record<string, number>;
}

export function createDiagnostic(subject: SubjectId, focus: string[], opts: { maxQuestions?: number; minQuestions?: number } = {}): DiagnosticState {
  return {
    subject,
    focus,
    maxQuestions: opts.maxQuestions ?? 10,
    minQuestions: opts.minQuestions ?? 6,
    queue: focus.map((id) => ({ conceptId: id, reason: `${conceptById[id]?.title ?? id} is a target of this diagnostic.` })),
    asked: [],
    responses: [],
    probed: {},
    misconceptionChecks: {},
  };
}

function pickQuestion(task: ProbeTask, asked: Set<string>): Question | null {
  let pool = (questionsByConcept[task.conceptId] ?? []).filter((q) => !asked.has(q.id));
  if (task.misconceptionId) {
    const mid = task.misconceptionId;
    const offering = (q: Question) => questionOpportunities(q).includes(mid);
    const sameConcept = pool.filter(offering);
    const anyConcept = questions.filter((q) => !asked.has(q.id) && offering(q));
    pool = sameConcept.length ? sameConcept : anyConcept.length ? anyConcept : pool;
  }
  if (!pool.length) return null;
  const target = task.preferHarder ? 3 : 2;
  return [...pool].sort((a, b) => Math.abs(a.difficulty - target) - Math.abs(b.difficulty - target) || a.id.localeCompare(b.id))[0];
}

export function nextQuestion(state: DiagnosticState): { question: Question; reason: string; state: DiagnosticState } | null {
  if (state.asked.length >= state.maxQuestions) return null;
  const asked = new Set(state.asked);
  let queue = [...state.queue];

  // Breadth fill: if the queue runs dry early, check nearby foundations.
  if (!queue.length && state.asked.length < state.minQuestions) {
    const nearby = state.focus.flatMap((f) => ancestors(f, conceptById));
    const subjectRest = concepts.filter((c) => c.subject === state.subject).map((c) => c.id);
    const candidates = [...new Set([...nearby, ...subjectRest])].filter((id) => !state.probed[id]);
    queue = candidates.slice(0, state.minQuestions - state.asked.length).map((id) => ({
      conceptId: id,
      reason: `Broadening the check: ${conceptById[id].title} supports this topic and has not been checked yet.`,
    }));
  }

  while (queue.length) {
    const task = queue.shift()!;
    const q = pickQuestion(task, asked);
    if (q) return { question: q, reason: task.reason, state: { ...state, queue } };
  }
  return null;
}

export function answerDiagnostic(
  state: DiagnosticState,
  question: Question,
  response: string,
  confidence: Confidence,
  reason: string,
): { state: DiagnosticState; grade: GradeResult } {
  const grade = gradeResponse(question, response);
  const cid = question.conceptId;
  const probed = { ...state.probed, [cid]: { asked: (state.probed[cid]?.asked ?? 0) + 1, correct: (state.probed[cid]?.correct ?? 0) + (grade.correct ? 1 : 0) } };
  const queue = [...state.queue];
  const queued = new Set(queue.map((t) => t.conceptId + (t.misconceptionId ?? '')));
  const title = conceptById[cid]?.title ?? cid;
  const misconceptionChecks = { ...state.misconceptionChecks };

  if (!grade.correct) {
    if (grade.misconceptionId) {
      const mid = grade.misconceptionId;
      misconceptionChecks[mid] = (misconceptionChecks[mid] ?? 0) + 1;
      if (misconceptionChecks[mid] === 1) {
        queue.unshift({
          conceptId: misconceptionById[mid]?.conceptId ?? cid,
          misconceptionId: mid,
          reason: `Your answer matched the pattern "${misconceptionById[mid]?.name}". One more item checks whether it recurs or was a one-off slip.`,
        });
      }
    }
    for (const p of conceptById[cid]?.prerequisites ?? []) {
      if (!probed[p] && !queued.has(p)) {
        queue.push({ conceptId: p, reason: `You missed an item on ${title}, so CORTEX is checking its prerequisite, ${conceptById[p].title}.` });
        queued.add(p);
      }
    }
  } else if (confidence === 1 && probed[cid].asked < 2) {
    queue.unshift({ conceptId: cid, reason: `Your previous answer on ${title} was correct, but you marked it as a guess. One more item confirms it.` });
  } else if (state.focus.includes(cid) && probed[cid].asked < 2) {
    queue.push({ conceptId: cid, preferHarder: true, reason: `Correct on a target concept. A stretch item on ${title} confirms the result is not a one-off.` });
  }

  const responses: DiagnosticResponse[] = [
    ...state.responses,
    { questionId: question.id, response, correct: grade.correct, confidence, misconceptionId: grade.misconceptionId, reason },
  ];
  return {
    state: { ...state, queue, probed, misconceptionChecks, asked: [...state.asked, question.id], responses },
    grade,
  };
}

// ── Report ────────────────────────────────────────────────────────────────

export type ConceptVerdict = 'secure' | 'shaky' | 'gap';

export interface DiagnosticReport {
  concepts: { conceptId: string; asked: number; correct: number; verdict: ConceptVerdict; evidence: DiagnosticResponse[] }[];
  rootCauses: { conceptId: string; chain: string[]; explanation: string }[];
  misconceptions: { misconceptionId: string; count: number; questionIds: string[]; status: 'single' | 'repeated' }[];
  calibration: { confidentWrong: number; unsureRight: number; total: number };
  summary: string[];
}

export function buildReport(responses: DiagnosticResponse[]): DiagnosticReport {
  const byConcept = new Map<string, DiagnosticResponse[]>();
  for (const r of responses) {
    const cid = questions.find((q) => q.id === r.questionId)?.conceptId;
    if (!cid) continue;
    (byConcept.get(cid) ?? byConcept.set(cid, []).get(cid)!).push(r);
  }
  const conceptResults = [...byConcept.entries()].map(([conceptId, ev]) => {
    const correct = ev.filter((e) => e.correct).length;
    const allConfident = ev.every((e) => e.confidence >= 2);
    const verdict: ConceptVerdict = correct === ev.length && allConfident ? 'secure' : correct / ev.length >= 0.5 ? 'shaky' : 'gap';
    return { conceptId, asked: ev.length, correct, verdict, evidence: ev };
  });
  const verdictOf = Object.fromEntries(conceptResults.map((c) => [c.conceptId, c.verdict]));

  // Root causes: for each gap, find the deepest chain of gaps beneath it.
  const rootCauses: DiagnosticReport['rootCauses'] = [];
  const gapIds = conceptResults.filter((c) => c.verdict === 'gap').map((c) => c.conceptId);
  // A misconception observed on a concept may "live" in a deeper prerequisite
  // (e.g. cause/consequence confusion belongs to Historical Causation). If that
  // home concept is itself a gap and an ancestor, treat it as a link in the chain.
  const misconceptionHomes = (id: string): string[] => {
    const ev = byConcept.get(id) ?? [];
    const homes = ev.map((e) => (e.misconceptionId ? misconceptionById[e.misconceptionId]?.conceptId : undefined));
    const anc = ancestors(id, conceptById);
    return [...new Set(homes.filter((h): h is string => !!h && h !== id && verdictOf[h] === 'gap' && anc.includes(h)))];
  };
  const chainBelow = (id: string): string[] => {
    const direct = (conceptById[id]?.prerequisites ?? []).filter((p) => verdictOf[p] === 'gap');
    const gapPrereqs = [...new Set([...direct, ...misconceptionHomes(id)])];
    if (!gapPrereqs.length) return [id];
    const chains = gapPrereqs.map(chainBelow).sort((a, b) => b.length - a.length);
    return [id, ...chains[0]];
  };
  // Process the most advanced gaps first.
  const advanced = gapIds.filter((id) => !gapIds.some((other) => other !== id && ancestors(other, conceptById).includes(id)));
  for (const id of advanced) {
    const chain = chainBelow(id);
    const root = chain[chain.length - 1];
    rootCauses.push({
      conceptId: root,
      chain,
      explanation:
        chain.length > 1
          ? `Difficulty with ${conceptById[chain[0]].title} likely traces back to ${conceptById[root].title}: ${chain.map((c) => conceptById[c].title).join(' → ')}. Strengthening ${conceptById[root].title} first should make the rest easier.`
          : `${conceptById[root].title} shows a gap, and its checked prerequisites look solid — so this is likely a gap in the concept itself rather than in its foundations.`,
    });
  }

  const misMap = new Map<string, string[]>();
  for (const r of responses) if (r.misconceptionId) (misMap.get(r.misconceptionId) ?? misMap.set(r.misconceptionId, []).get(r.misconceptionId)!).push(r.questionId);
  const mis = [...misMap.entries()].map(([misconceptionId, qids]) => ({
    misconceptionId,
    count: qids.length,
    questionIds: qids,
    status: (qids.length >= 2 ? 'repeated' : 'single') as 'single' | 'repeated',
  }));

  const calibration = {
    confidentWrong: responses.filter((r) => !r.correct && r.confidence === 3).length,
    unsureRight: responses.filter((r) => r.correct && r.confidence === 1).length,
    total: responses.length,
  };

  const summary: string[] = [];
  const correct = responses.filter((r) => r.correct).length;
  summary.push(`${correct} of ${responses.length} items correct across ${conceptResults.length} concepts.`);
  if (rootCauses.some((r) => r.chain.length > 1)) {
    const r = rootCauses.find((x) => x.chain.length > 1)!;
    summary.push(`Likely root cause: ${conceptById[r.conceptId].title}, a prerequisite of ${conceptById[r.chain[0]].title}.`);
  }
  for (const m of mis) {
    summary.push(
      m.status === 'repeated'
        ? `Repeated pattern: "${misconceptionById[m.misconceptionId]?.name}" appeared on ${m.count} different items.`
        : `Possible slip: "${misconceptionById[m.misconceptionId]?.name}" appeared once — not yet a pattern.`,
    );
  }
  if (calibration.confidentWrong > 0) summary.push(`${calibration.confidentWrong} answer(s) were wrong while marked "sure" — confident errors often point to a misconception rather than a careless slip.`);
  if (calibration.unsureRight > 0) summary.push(`${calibration.unsureRight} correct answer(s) were marked as guesses; those count for less until confirmed.`);
  return { concepts: conceptResults, rootCauses, misconceptions: mis, calibration, summary };
}
