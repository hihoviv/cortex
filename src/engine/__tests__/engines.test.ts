import { describe, expect, it } from 'vitest';
import { conceptById, concepts, questionById } from '../../data';
import { answerDiagnostic, buildReport, createDiagnostic, nextQuestion } from '../diagnostic';
import { gradeResponse, parseNumber } from '../grading';
import { canMove, generatePath } from '../path';
import { adaptDifficulty, baseDifficulty, reviewFlashcard, selectPracticeQuestion } from '../practice';
import { computeMastery } from '../mastery';
import { ancestors, descendants, layeredLayout } from '../graph';
import { ev, rng } from './helpers';

describe('grading', () => {
  it('parses numbers, fractions, and unicode minus', () => {
    expect(parseNumber('12')).toBe(12);
    expect(parseNumber('−3.5')).toBe(-3.5);
    expect(parseNumber('2/4')).toBe(0.5);
    expect(parseNumber('1/0')).toBeNull();
    expect(parseNumber('abc')).toBeNull();
  });
  it('maps characteristic numeric errors to misconceptions', () => {
    const q = questionById['q-ap-2'];
    expect(gradeResponse(q, '38').correct).toBe(true);
    expect(gradeResponse(q, '84').misconceptionId).toBe('mc-area-perimeter');
    expect(gradeResponse(q, '50').misconceptionId).toBeUndefined();
  });
  it('maps distractors to misconceptions', () => {
    const q = questionById['q-prop-2'];
    expect(gradeResponse(q, 'b')).toMatchObject({ correct: false, misconceptionId: 'mc-additive-proportion' });
    expect(gradeResponse(q, 'a').correct).toBe(true);
  });
});

describe('graph', () => {
  it('finds transitive prerequisites and dependents', () => {
    expect(ancestors('geo-similarity', conceptById)).toEqual(expect.arrayContaining(['alg-proportions', 'geo-dilations', 'alg-equations']));
    expect(descendants('alg-proportions', conceptById)).toContain('geo-similarity');
  });
  it('lays out prerequisites to the left of dependents', () => {
    const pos = layeredLayout(conceptById);
    for (const c of concepts) for (const p of c.prerequisites) expect(pos[p].x).toBeLessThan(pos[c.id].x);
  });
});

describe('adaptive diagnostic', () => {
  it('drills into prerequisites after a miss', () => {
    let s = createDiagnostic('geometry', ['geo-similarity']);
    const first = nextQuestion(s)!;
    expect(first.question.conceptId).toBe('geo-similarity');
    const wrong = first.question.type === 'numeric' ? '-999' : first.question.choices!.find((c) => c.id !== first.question.answer)!.id;
    s = answerDiagnostic(first.state, first.question, wrong, 3, first.reason).state;
    const queuedConcepts = s.queue.map((t) => t.conceptId);
    for (const p of conceptById['geo-similarity'].prerequisites) expect(queuedConcepts).toContain(p);
  });

  it('asks a second item that offers the same misconception', () => {
    let s = createDiagnostic('geometry', ['geo-similarity']);
    const q = questionById['q-sim-1'];
    s = answerDiagnostic(s, q, '11', 3, 'test').state;
    expect(s.queue[0].misconceptionId).toBe('mc-additive-proportion');
    const next = nextQuestion(s)!;
    expect(next.question.id).not.toBe('q-sim-1');
  });

  it('never repeats a question and respects the maximum', () => {
    let s = createDiagnostic('algebra', ['alg-slope-intercept'], { maxQuestions: 8 });
    const seen = new Set<string>();
    for (let i = 0; i < 20; i++) {
      const n = nextQuestion(s);
      if (!n) break;
      expect(seen.has(n.question.id)).toBe(false);
      seen.add(n.question.id);
      const wrong = n.question.type === 'numeric' ? '-999' : n.question.choices!.find((c) => c.id !== n.question.answer)!.id;
      s = answerDiagnostic(n.state, n.question, wrong, 2, n.reason).state;
    }
    expect(seen.size).toBeLessThanOrEqual(8);
  });

  it('reports a root cause chain through prerequisite gaps', () => {
    const report = buildReport([
      { questionId: 'q-sim-1', response: '11', correct: false, confidence: 3, misconceptionId: 'mc-additive-proportion', reason: '' },
      { questionId: 'q-sim-4', response: '14.6', correct: false, confidence: 3, misconceptionId: 'mc-additive-proportion', reason: '' },
      { questionId: 'q-prop-1', response: '11', correct: false, confidence: 3, misconceptionId: 'mc-additive-proportion', reason: '' },
      { questionId: 'q-tri-1', response: '67', correct: true, confidence: 3, reason: '' },
    ]);
    const root = report.rootCauses.find((r) => r.chain[0] === 'geo-similarity');
    expect(root?.conceptId).toBe('alg-proportions');
    expect(report.misconceptions[0]).toMatchObject({ misconceptionId: 'mc-additive-proportion', status: 'repeated' });
    expect(report.calibration.confidentWrong).toBe(3);
  });
});

describe('learning path', () => {
  const now = 10_000_000;
  const evidence = [
    ...['q-prop-1', 'q-prop-2', 'q-prop-3'].map((q, i) => ev({ conceptId: 'alg-proportions', questionId: q, correct: false, ts: now - 1e5 + i })),
    ...Array.from({ length: 6 }, (_, i) => ev({ conceptId: 'geo-triangle-angles', correct: true, ts: now - 5e4 + i })),
  ];
  const mastery = computeMastery({ evidence, conceptIds: concepts.map((c) => c.id), priors: {}, now });
  const path = generatePath({ index: conceptById, mastery, findings: [], goals: ['geo-similarity'], minutesPerDay: 30, now });

  it('schedules weak prerequisites before the goal', () => {
    const order = path.items.map((i) => i.conceptId);
    expect(order).toContain('geo-similarity');
    expect(order).toContain('alg-proportions');
    expect(order.indexOf('alg-proportions')).toBeLessThan(order.indexOf('geo-similarity'));
  });
  it('explains every recommendation', () => {
    for (const it of path.items) expect(it.reasons.length).toBeGreaterThan(0);
    const prop = path.items.find((i) => i.conceptId === 'alg-proportions')!;
    expect(prop.reasons.join(' ')).toMatch(/depends on this/);
  });
  it('skips mastered prerequisites', () => {
    expect(path.items.map((i) => i.conceptId)).not.toContain('geo-triangle-angles');
  });
  it('packs activities into days within the time budget', () => {
    const byDay = new Map<number, number>();
    for (const it of path.items) byDay.set(it.day, (byDay.get(it.day) ?? 0) + it.minutes);
    for (const [, mins] of byDay) expect(mins).toBeLessThanOrEqual(Math.max(30, ...path.items.map((i) => i.minutes)));
  });
  it('refuses reorders that break prerequisites', () => {
    const items = path.items;
    const goalIdx = items.findIndex((i) => i.conceptId === 'geo-similarity');
    expect(canMove(items, goalIdx, 0, conceptById).ok).toBe(false);
  });
});

describe('practice selection', () => {
  it('maps estimates to difficulty transparently', () => {
    expect(baseDifficulty(0.2)).toBe(1);
    expect(baseDifficulty(0.5)).toBe(2);
    expect(baseDifficulty(0.9)).toBe(3);
    expect(adaptDifficulty(2, [{ questionId: 'a', correct: true }, { questionId: 'b', correct: true }]).level).toBe(3);
    expect(adaptDifficulty(2, [{ questionId: 'a', correct: false }]).level).toBe(1);
  });
  it('returns targeted questions with a reason and avoids repeats', () => {
    const mastery = computeMastery({ evidence: [], conceptIds: concepts.map((c) => c.id), priors: {}, now: 0 });
    const r = rng(1);
    const session: { questionId: string; correct: boolean }[] = [];
    for (let i = 0; i < 3; i++) {
      const pick = selectPracticeQuestion({ mode: 'targeted', conceptId: 'alg-slope', mastery, findings: [], goals: [], subjects: [], session, recentEvidence: [], now: 0, rng: r })!;
      expect(pick.question.conceptId).toBe('alg-slope');
      expect(pick.reason.length).toBeGreaterThan(10);
      expect(session.map((s) => s.questionId)).not.toContain(pick.question.id);
      session.push({ questionId: pick.question.id, correct: true });
    }
  });
  it('misconception mode only serves items that offer the misconception', () => {
    const mastery = computeMastery({ evidence: [], conceptIds: concepts.map((c) => c.id), priors: {}, now: 0 });
    const pick = selectPracticeQuestion({ mode: 'misconception', misconceptionId: 'mc-ssa', mastery, findings: [], goals: [], subjects: [], session: [], recentEvidence: [], now: 0, rng: rng(2) })!;
    const q = pick.question;
    const offers = q.choices?.some((c) => c.misconceptionId === 'mc-ssa');
    expect(offers).toBe(true);
  });
  it('Leitner boxes advance and reset', () => {
    expect(reviewFlashcard(1, true, 0).box).toBe(2);
    expect(reviewFlashcard(4, false, 0).box).toBe(1);
    expect(reviewFlashcard(5, true, 0).box).toBe(5);
  });
});
