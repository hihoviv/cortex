// FICTIONAL demonstration workspace. "Maya Chen" is not a real student and
// every answer below is scripted to illustrate how CORTEX works.
import type { Confidence, DiagnosticRecord, Evidence, EvidenceSource, Note, Session, Workspace } from '../types';
import { questionById, conceptById } from './index';
import { gradeResponse, makeEvidence } from '../engine/grading';
import { uid } from '../lib/id';

const DAY = 86_400_000;

type Script = [qid: string, response: string, daysAgo: number, confidence?: Confidence, hints?: number, source?: EvidenceSource];

// Responses: choice id for choice items, number for numeric items. A response
// equal to the answer is correct; otherwise it is graded like any real answer.
const SCRIPT: Script[] = [
  // Week 1 — algebra foundations (strong)
  ['q-exp-1', '9', 21, 3], ['q-exp-2', 'a', 21, 3], ['q-exp-3', 'a', 21, 2], ['q-exp-1', '9', 16, 3], ['q-exp-2', 'a', 12, 3], ['q-exp-3', 'a', 9, 3],
  ['q-dist-1', 'a', 20, 3], ['q-dist-2', 'a', 20, 3], ['q-dist-3', 'a', 19, 2], ['q-dist-4', 's2', 15, 3], ['q-dist-1', 'a', 11, 3], ['q-dist-2', 'a', 8, 3],
  ['q-eq-1', '5', 20, 3], ['q-eq-2', '5', 19, 3], ['q-eq-3', '8', 18, 2, 1], ['q-eq-1', '5', 12, 3], ['q-eq-2', '5', 7, 3], ['q-eq-3', '8', 5, 3],
  ['q-cp-1', 'a', 19, 3], ['q-cp-2', 'a', 19, 3], ['q-cp-3', '8', 14, 3], ['q-cp-1', 'a', 6, 3],
  // Lines & angles — mastered early, not revisited (→ needs review)
  ['q-ang-1', '63', 22, 3], ['q-ang-2', 'a', 22, 3], ['q-ang-3', '60', 21, 3], ['q-ang-1', '63', 20, 3], ['q-ang-2', 'a', 19, 3], ['q-ang-3', '60', 19, 3],
  // Parallel lines — recurring corresponding/alternate confusion
  ['q-par-1', 'a', 13, 2], ['q-par-2', 'a', 13, 3], ['q-par-3', '110', 12, 2, 1], ['q-par-4', 'a', 10, 3], ['q-par-1', 'b', 9, 3],
  // Triangle angles — mostly secure
  ['q-tri-1', '67', 11, 3], ['q-tri-2', '53', 10, 2], ['q-tri-3', 'b', 10, 2], ['q-tri-1', '67', 6, 3], ['q-tri-2', '53', 4, 3],
  // Area & perimeter — a single slip, then corrected
  ['q-ap-1', '36', 17, 3], ['q-ap-2', '84', 16, 3], ['q-ap-3', 'b', 15, 2], ['q-ap-2', '38', 9, 3], ['q-ap-4', '84', 8, 3],
  // Proportions — one additive-reasoning answer so far (not yet a pattern)
  ['q-prop-1', '8', 8, 2], ['q-prop-3', '21', 6, 3], ['q-prop-1', '8', 3, 2, 1],
  // Transformations
  ['q-tr-1', 'b', 7, 3], ['q-tr-2', 'a', 7, 2], ['q-tr-3', 'a', 5, 3], ['q-tr-1', 'a', 2, 3],
  // Linear functions
  ['q-lf-1', 'a', 4, 3], ['q-lf-2', '135', 4, 2],
  // History module (light)
  ['q-cau-1', 'a', 6, 3], ['q-cau-2', 'a', 5, 2], ['q-src-1', 'b', 5, 3], ['q-src-2', 'a', 3, 3],
];

export function buildDemoWorkspace(now = Date.now()): Workspace {
  const evidence: Evidence[] = [];
  const counter: Record<number, number> = {};
  for (const [qid, response, daysAgo, confidence = 3, hints = 0, source = 'practice'] of SCRIPT) {
    const q = questionById[qid];
    if (!q) throw new Error(`Demo script references missing question ${qid}`);
    counter[daysAgo] = (counter[daysAgo] ?? 0) + 1;
    // Spread answers through a late-afternoon study block on each day.
    const ts = now - daysAgo * DAY - 6 * 3_600_000 + counter[daysAgo] * 95_000;
    evidence.push(makeEvidence(q, response, gradeResponse(q, response), { confidence, hintsUsed: hints, source, ts }));
  }

  // Group evidence into study sessions by day.
  const byDay = new Map<number, Evidence[]>();
  for (const e of evidence) {
    const d = Math.floor((now - e.ts) / DAY);
    (byDay.get(d) ?? byDay.set(d, []).get(d)!).push(e);
  }
  const sessions: Session[] = [...byDay.values()].map((evs) => {
    const conceptIds = [...new Set(evs.map((e) => e.conceptId))];
    return {
      id: uid('s'),
      kind: 'practice',
      label: conceptIds.length === 1 ? `Practice · ${conceptById[conceptIds[0]].title}` : `Mixed practice · ${conceptIds.length} concepts`,
      startedAt: Math.min(...evs.map((e) => e.ts)) - 60_000,
      endedAt: Math.max(...evs.map((e) => e.ts)),
      conceptIds,
      questions: evs.length,
      correct: evs.filter((e) => e.correct).length,
    };
  });

  // An earlier diagnostic, consistent with the parallel-lines evidence above.
  const parEv = evidence.filter((e) => ['geo-parallel', 'geo-angles', 'geo-triangle-angles'].includes(e.conceptId) && Math.floor((now - e.ts) / DAY) >= 10 && Math.floor((now - e.ts) / DAY) <= 13);
  parEv.forEach((e) => (e.source = 'diagnostic'));
  const diagnostics: DiagnosticRecord[] = [
    {
      id: uid('dg'),
      startedAt: Math.min(...parEv.map((e) => e.ts)) - 60_000,
      finishedAt: Math.max(...parEv.map((e) => e.ts)),
      subject: 'geometry',
      focusConcepts: ['geo-parallel', 'geo-triangle-angles'],
      responses: parEv.map((e) => ({
        questionId: e.questionId,
        response: e.response,
        correct: e.correct,
        confidence: e.confidence,
        misconceptionId: e.misconceptionId,
        reason: 'Part of the "Angles & parallel lines" diagnostic.',
      })),
      reflection: {
        prompt: 'Which angle pair is hardest for you to tell apart, and why?',
        text: 'I know some pairs are equal but I mix up which name goes with which. I think I just look for a Z shape.',
        checklist: ['I can name each angle pair by position'],
      },
    },
  ];

  const notes: Note[] = [
    {
      id: uid('n'),
      conceptId: 'geo-parallel',
      title: 'Angle pairs — my rule of thumb',
      body: 'Corresponding = same corner at both intersections (F shape).\nAlternate interior = inside the lines, opposite sides (Z shape).\nCo-interior = inside, same side → add to 180 (C shape).',
      createdAt: now - 9 * DAY,
      updatedAt: now - 9 * DAY,
    },
    {
      id: uid('n'),
      conceptId: 'alg-proportions',
      title: 'Question for class',
      body: 'Why can\'t I just add the same number to both parts of a ratio? Ask Ms. Rivera.',
      createdAt: now - 6 * DAY,
      updatedAt: now - 6 * DAY,
    },
  ];

  return {
    id: 'demo',
    name: 'Demo · Maya Chen (fictional)',
    kind: 'demo',
    createdAt: now - 23 * DAY,
    onboarded: true,
    profile: {
      displayName: 'Maya Chen',
      gradeLevel: 9,
      subjects: ['geometry', 'algebra', 'history'],
      goals: ['geo-similarity', 'geo-congruence'],
      targetConcepts: ['geo-similarity', 'geo-congruence'],
      familiarity: { geometry: 1, algebra: 1, history: 0 },
      minutesPerDay: 30,
      preferredActivities: ['lesson', 'practice', 'visual'],
    },
    evidence,
    sessions,
    diagnostics,
    path: null,
    notes,
    flashcards: {},
    lessons: { 'geo-parallel': { stepsDone: 3 } },
    notifications: [
      {
        id: uid('nt'),
        ts: now - 10 * DAY,
        title: 'Pattern noticed: angle-pair names',
        body: 'Your answers suggest corresponding and alternate interior angles are being mixed up. See the Misconception Lab.',
        read: false,
        link: '#/lab',
      },
      { id: uid('nt'), ts: now - 9 * DAY, title: 'Concept mastered: Algebraic Expressions', body: 'Consistent evidence across 6 answers.', read: true, link: '#/map?concept=alg-expressions' },
    ],
  };
}

/** Scripted answer policy used when the guided demo auto-plays Maya's diagnostic. */
export function mayaAnswer(qid: string): { response: string; confidence: Confidence } {
  const q = questionById[qid];
  const additive = q.choices?.find((c) => c.misconceptionId === 'mc-additive-proportion') ?? q.numericMisconceptions?.find((n) => n.misconceptionId === 'mc-additive-proportion');
  if (additive) return { response: 'id' in additive ? additive.id : String(additive.value), confidence: 3 };
  const weak = ['alg-proportions', 'geo-dilations', 'geo-similarity'];
  if (!weak.includes(q.conceptId)) return { response: String(q.answer), confidence: 3 };
  if (q.type === 'numeric') return { response: String(Number(q.answer) + 3), confidence: 2 };
  const wrong = q.choices!.find((c) => c.id !== q.answer && !c.misconceptionId) ?? q.choices!.find((c) => c.id !== q.answer)!;
  return { response: wrong.id, confidence: 2 };
}
