import { describe, expect, it } from 'vitest';
import { computeMastery, evidenceWeight, retention, MASTERY_PARAMS } from '../mastery';
import { ev } from './helpers';

const DAY = 86_400_000;
const run = (evidence: ReturnType<typeof ev>[], opts: { now?: number; prior?: number; mis?: string[] } = {}) =>
  computeMastery({
    evidence,
    conceptIds: ['c'],
    priors: { c: opts.prior ?? 0.35 },
    now: opts.now ?? (evidence.at(-1)?.ts ?? 0) + 1000,
    activeMisconceptionConcepts: new Set(opts.mis ?? []),
  }).c;

describe('mastery engine', () => {
  it('reports not-started with no evidence', () => {
    const m = run([]);
    expect(m.status).toBe('not-started');
    expect(m.evidenceCount).toBe(0);
  });

  it('never treats one correct answer as mastery', () => {
    const m = run([ev({ conceptId: 'c', correct: true, difficulty: 3 })]);
    expect(m.status).not.toBe('mastered');
  });

  it('reaches mastery after consistent correct evidence', () => {
    const e = Array.from({ length: 8 }, () => ev({ conceptId: 'c', correct: true }));
    const m = run(e);
    expect(m.status).toBe('mastered');
    expect(m.p).toBeGreaterThan(0.8);
  });

  it('drops out of mastered after a wrong answer', () => {
    const e = Array.from({ length: 8 }, () => ev({ conceptId: 'c', correct: true }));
    const before = run(e);
    const after = run([...e, ev({ conceptId: 'c', correct: false })]);
    expect(after.p).toBeLessThan(before.p);
    expect(after.status).not.toBe('mastered');
  });

  it('gives less credit for correct answers that used hints', () => {
    const plain = run([ev({ conceptId: 'c', correct: true })]);
    const hinted = run([ev({ conceptId: 'c', correct: true, hintsUsed: 2 })]);
    expect(hinted.p).toBeLessThan(plain.p);
    expect(hinted.p).toBeGreaterThan(run([]).p);
  });

  it('treats confident errors as stronger evidence than guesses', () => {
    const sure = run([ev({ conceptId: 'c', correct: false, confidence: 3 })]);
    const guess = run([ev({ conceptId: 'c', correct: false, confidence: 1 })]);
    expect(sure.p).toBeLessThan(guess.p);
  });

  it('gives less credit to correct guesses', () => {
    const sure = run([ev({ conceptId: 'c', correct: true, confidence: 3 })]);
    const guess = run([ev({ conceptId: 'c', correct: true, confidence: 1 })]);
    expect(guess.p).toBeLessThan(sure.p);
  });

  it('weights harder correct answers more and easier misses more', () => {
    expect(evidenceWeight({ correct: true, difficulty: 3, hintsUsed: 0, confidence: 3, source: 'practice' }).weight).toBeGreaterThan(
      evidenceWeight({ correct: true, difficulty: 1, hintsUsed: 0, confidence: 3, source: 'practice' }).weight,
    );
    expect(evidenceWeight({ correct: false, difficulty: 1, hintsUsed: 0, confidence: 3, source: 'practice' }).weight).toBeGreaterThan(
      evidenceWeight({ correct: false, difficulty: 3, hintsUsed: 0, confidence: 3, source: 'practice' }).weight,
    );
  });

  it('weights recent evidence more than old evidence (can recover)', () => {
    const early = Array.from({ length: 4 }, () => ev({ conceptId: 'c', correct: false }));
    const late = Array.from({ length: 4 }, () => ev({ conceptId: 'c', correct: true }));
    const improving = run([...early, ...late]);
    const declining = run([...late.map((e) => ({ ...e, ts: e.ts - 1e6 })), ...early.map((e) => ({ ...e, ts: e.ts + 1e6 }))]);
    expect(improving.p).toBeGreaterThan(declining.p);
  });

  it('flags needs-review after a long gap', () => {
    const e = Array.from({ length: 8 }, (_, i) => ev({ conceptId: 'c', correct: true, ts: i * 1000 }));
    const fresh = run(e, { now: 8000 });
    const stale = run(e, { now: 8000 + 30 * DAY });
    expect(fresh.status).toBe('mastered');
    expect(stale.status).toBe('needs-review');
    expect(stale.effective).toBeLessThan(fresh.effective);
  });

  it('lets a detected misconception override the status', () => {
    const e = Array.from({ length: 8 }, () => ev({ conceptId: 'c', correct: true }));
    expect(run(e, { mis: ['c'] }).status).toBe('misconception');
  });

  it('keeps estimates within [0, 1] under extreme input', () => {
    const many = Array.from({ length: 200 }, (_, i) => ev({ conceptId: 'c', correct: i % 7 !== 0, difficulty: 3 }));
    const m = run(many);
    expect(m.p).toBeGreaterThan(0);
    expect(m.p).toBeLessThan(1);
    expect(m.history).toHaveLength(200);
  });

  it('is order-independent of input array order (sorted by time)', () => {
    const e = [ev({ conceptId: 'c', correct: true }), ev({ conceptId: 'c', correct: false }), ev({ conceptId: 'c', correct: true })];
    expect(run([...e].reverse()).p).toBeCloseTo(run(e).p, 10);
  });

  it('spaced correct answers increase stability', () => {
    const spaced = run([ev({ conceptId: 'c', correct: true, ts: 0 }), ev({ conceptId: 'c', correct: true, ts: 2 * DAY }), ev({ conceptId: 'c', correct: true, ts: 6 * DAY })]);
    const massed = run([ev({ conceptId: 'c', correct: true, ts: 0 }), ev({ conceptId: 'c', correct: true, ts: 1000 }), ev({ conceptId: 'c', correct: true, ts: 2000 })]);
    expect(spaced.stabilityDays).toBeGreaterThan(massed.stabilityDays);
  });

  it('retention is 1 at zero days and ~0.7 at the stability horizon', () => {
    expect(retention(0, 5)).toBe(1);
    expect(retention(5, 5)).toBeCloseTo(MASTERY_PARAMS.reviewRetentionThreshold, 5);
  });

  it('produces a human-readable trace', () => {
    const m = run([ev({ conceptId: 'c', correct: true, hintsUsed: 1 })]);
    expect(m.trace[0]).toMatch(/Correct .*hint/);
  });
});
