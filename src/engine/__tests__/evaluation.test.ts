/**
 * Reproducible evaluation of the diagnostic + recommendation pipeline on
 * SYNTHETIC students (simulated answer policies with known hidden states).
 * This measures internal consistency of the algorithms — it says nothing
 * about real learners. Run: npm run evaluate
 */
import { describe, expect, it } from 'vitest';
import type { Confidence, Question, SubjectId } from '../../types';
import { conceptById, concepts, questionById, questionOpportunities } from '../../data';
import { answerDiagnostic, buildReport, createDiagnostic, nextQuestion } from '../diagnostic';
import { gradeResponse, makeEvidence } from '../grading';
import { computeMastery } from '../mastery';
import { detectMisconceptions } from '../misconceptions';
import { generatePath } from '../path';
import { ancestors } from '../graph';
import { rng } from './helpers';

interface SyntheticStudent {
  name: string;
  subject: SubjectId;
  focus: string[];
  /** Concepts the student does NOT know (everything else is known). */
  gaps: string[];
  /** Misconceptions the student holds. */
  misconceptions: string[];
  /** Expected root cause (deepest gap under the target), or null if the target itself. */
  expectedRoot: string | null;
}

const STUDENTS: SyntheticStudent[] = [
  { name: 'S1 proportions gap → similarity', subject: 'geometry', focus: ['geo-similarity'], gaps: ['alg-proportions', 'geo-dilations', 'geo-similarity'], misconceptions: ['mc-additive-proportion'], expectedRoot: 'alg-proportions' },
  { name: 'S2 similarity only', subject: 'geometry', focus: ['geo-similarity'], gaps: ['geo-similarity'], misconceptions: ['mc-sim-position'], expectedRoot: 'geo-similarity' },
  { name: 'S3 all secure', subject: 'geometry', focus: ['geo-similarity'], gaps: [], misconceptions: [], expectedRoot: null },
  { name: 'S4 parallel-line confusion', subject: 'geometry', focus: ['geo-parallel', 'geo-triangle-angles'], gaps: ['geo-parallel', 'geo-triangle-angles'], misconceptions: ['mc-corr-vs-alt', 'mc-cointerior-equal'], expectedRoot: 'geo-parallel' },
  { name: 'S5 slope order errors', subject: 'algebra', focus: ['alg-slope-intercept'], gaps: ['alg-slope', 'alg-slope-intercept'], misconceptions: ['mc-slope-order', 'mc-slope-inverted'], expectedRoot: 'alg-slope' },
  { name: 'S6 SSA belief', subject: 'geometry', focus: ['geo-congruence'], gaps: ['geo-congruence'], misconceptions: ['mc-ssa'], expectedRoot: 'geo-congruence' },
  { name: 'S7 distributive → inequalities', subject: 'algebra', focus: ['alg-inequalities'], gaps: ['alg-distributive', 'alg-equations', 'alg-inequalities'], misconceptions: ['mc-negative-distribute', 'mc-ineq-flip'], expectedRoot: 'alg-distributive' },
  { name: 'S8 cause/consequence reversal', subject: 'history', focus: ['hist-ww1-causes', 'hist-ww1-consequences'], gaps: ['hist-ww1-consequences'], misconceptions: ['mc-cause-consequence'], expectedRoot: 'hist-causation' },
];

/** Answer policy: misconception distractor (85 %) › knows concept (90 % correct) › guess. */
function respond(student: SyntheticStudent, q: Question, r: () => number): { response: string; confidence: Confidence } {
  const held = questionOpportunities(q).filter((m) => student.misconceptions.includes(m));
  if (held.length && r() < 0.85) {
    const mid = held[Math.floor(r() * held.length)];
    if (q.type === 'numeric') return { response: String(q.numericMisconceptions!.find((n) => n.misconceptionId === mid)!.value), confidence: 3 };
    return { response: q.choices!.find((c) => c.misconceptionId === mid)!.id, confidence: 3 };
  }
  const knows = !student.gaps.includes(q.conceptId);
  if (knows && r() < 0.9) return { response: String(q.answer), confidence: r() < 0.8 ? 3 : 2 };
  if (q.type === 'numeric') return { response: String(Number(q.answer) + 7), confidence: 1 };
  const wrong = q.choices!.filter((c) => c.id !== q.answer && !c.misconceptionId);
  const pool = wrong.length ? wrong : q.choices!.filter((c) => c.id !== q.answer);
  return { response: pool[Math.floor(r() * pool.length)].id, confidence: knows ? 2 : 1 };
}

function simulate(student: SyntheticStudent, seed: number) {
  const r = rng(seed);
  let state = createDiagnostic(student.subject, student.focus);
  const evidence = [];
  let ts = 1_000_000;
  for (;;) {
    const next = nextQuestion(state);
    if (!next) break;
    const { response, confidence } = respond(student, next.question, r);
    const res = answerDiagnostic(next.state, next.question, response, confidence, next.reason);
    state = res.state;
    evidence.push(makeEvidence(next.question, response, gradeResponse(next.question, response), { confidence, hintsUsed: 0, source: 'diagnostic', ts: (ts += 60_000) }));
  }
  const report = buildReport(state.responses);
  const findings = detectMisconceptions(evidence);
  const mastery = computeMastery({ evidence, conceptIds: concepts.map((c) => c.id), priors: {}, now: ts + 1000 });
  const path = generatePath({ index: conceptById, mastery, findings, goals: student.focus, minutesPerDay: 30, now: ts + 1000 });
  return { state, report, findings, path };
}

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

describe('synthetic evaluation', () => {
  const rows: { name: string; misTP: number; misFN: number; misFP: number; rootHit: number; rootTotal: number; pathOK: number; questions: number }[] = [];

  for (const s of STUDENTS) {
    const row = { name: s.name, misTP: 0, misFN: 0, misFP: 0, rootHit: 0, rootTotal: 0, pathOK: 0, questions: 0 };
    for (const seed of SEEDS) {
      const { report, path, state } = simulate(s, seed);
      row.questions += state.responses.length;
      const found = new Set(report.misconceptions.map((m) => m.misconceptionId));
      // A held misconception counts as detected if it surfaced at all; it can only be detected if offered.
      const offered = new Set(state.asked.flatMap((qid) => questionOpportunities(conceptQuestion(qid))));
      for (const m of s.misconceptions) if (offered.has(m)) (found.has(m) ? row.misTP++ : row.misFN++);
      for (const m of found) if (!s.misconceptions.includes(m)) row.misFP++;
      if (s.expectedRoot) {
        row.rootTotal++;
        const roots = report.rootCauses.map((rc) => rc.conceptId);
        if (roots.includes(s.expectedRoot)) row.rootHit++;
      }
      // Path check: every gap that is a prerequisite of a target appears before that target.
      const order = path.items.map((i) => i.conceptId);
      const ok = s.gaps.every((g) =>
        s.focus.every((f) => {
          if (!ancestors(f, conceptById).includes(g)) return true;
          const gi = order.indexOf(g);
          const fi = order.indexOf(f);
          return gi === -1 || fi === -1 || gi < fi;
        }),
      );
      if (ok) row.pathOK++;
    }
    rows.push(row);
  }

  it('prints the evaluation table', () => {
    const lines = ['| Student | Avg items | Misconception recall | False alarms | Root cause hit | Path respects prerequisites |', '|---|---|---|---|---|---|'];
    let tp = 0, fn = 0, fp = 0, rh = 0, rt = 0, po = 0;
    for (const r of rows) {
      tp += r.misTP; fn += r.misFN; fp += r.misFP; rh += r.rootHit; rt += r.rootTotal; po += r.pathOK;
      const recall = r.misTP + r.misFN ? `${r.misTP}/${r.misTP + r.misFN}` : 'n/a';
      lines.push(`| ${r.name} | ${(r.questions / SEEDS.length).toFixed(1)} | ${recall} | ${r.misFP} | ${r.rootTotal ? `${r.rootHit}/${r.rootTotal}` : 'n/a'} | ${r.pathOK}/${SEEDS.length} |`);
    }
    lines.push(`| **Total** | | **${tp}/${tp + fn} (${Math.round((tp / Math.max(1, tp + fn)) * 100)}%)** | **${fp}** | **${rh}/${rt} (${Math.round((rh / Math.max(1, rt)) * 100)}%)** | **${po}/${rows.length * SEEDS.length}** |`);
    console.log('\n' + lines.join('\n') + '\n');
    expect(rows.length).toBe(STUDENTS.length);
  });

  it('detects most held misconceptions that the diagnostic offered', () => {
    const tp = rows.reduce((s, r) => s + r.misTP, 0);
    const fn = rows.reduce((s, r) => s + r.misFN, 0);
    expect(tp / (tp + fn)).toBeGreaterThan(0.75);
  });

  it('raises no misconception false alarms for the all-secure student', () => {
    expect(rows.find((r) => r.name.startsWith('S3'))!.misFP).toBe(0);
  });

  it('always orders prerequisite gaps before targets', () => {
    for (const r of rows) expect(r.pathOK, r.name).toBe(SEEDS.length);
  });
});

function conceptQuestion(id: string) {
  return questionById[id];
}
