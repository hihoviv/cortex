import { describe, expect, it } from 'vitest';
import { detectMisconceptions, activeMisconceptionConcepts } from '../misconceptions';
import { ev } from './helpers';

const M = 'mc-additive-proportion';
const opp = (q: string, opts: { hit?: boolean; correct?: boolean } = {}) =>
  ev({ conceptId: 'alg-proportions', questionId: q, correct: opts.correct ?? !opts.hit, misconceptionId: opts.hit ? M : undefined, opportunities: [M] });

describe('misconception detection', () => {
  it('ignores misconceptions that never occurred', () => {
    expect(detectMisconceptions([opp('a', { correct: true })])).toHaveLength(0);
  });

  it('treats a single occurrence as a slip, not a pattern', () => {
    const f = detectMisconceptions([opp('a', { hit: true })]);
    expect(f[0].status).toBe('single');
  });

  it('flags a recurring pattern across different questions', () => {
    const f = detectMisconceptions([opp('a', { hit: true }), opp('b', { hit: true })]);
    expect(f[0].status).toBe('recurring');
    expect(f[0].distinctQuestions).toBe(2);
    expect(activeMisconceptionConcepts(f).has('alg-proportions')).toBe(true);
  });

  it('does not call it recurring when the same question is repeated', () => {
    const f = detectMisconceptions([opp('a', { hit: true }), opp('a', { hit: true })]);
    expect(f[0].status).toBe('single');
  });

  it('does not call it recurring when it is rare relative to opportunities', () => {
    const e = [opp('a', { hit: true }), ...['b', 'c', 'd', 'e'].map((q) => opp(q, { correct: true })), opp('f', { hit: true })];
    // 2 occurrences / 6 opportunities = 0.33 < 0.34
    const f = detectMisconceptions(e);
    expect(f[0].status).not.toBe('recurring');
  });

  it('moves through resolving to resolved with correct answers afterward', () => {
    const base = [opp('a', { hit: true }), opp('b', { hit: true })];
    expect(detectMisconceptions([...base, opp('c', { correct: true })])[0].status).toBe('resolving');
    expect(detectMisconceptions([...base, opp('c'), opp('d'), opp('e')])[0].status).toBe('resolved');
  });

  it('resets the streak when the misconception reappears', () => {
    const e = [opp('a', { hit: true }), opp('b', { hit: true }), opp('c'), opp('d'), opp('e', { hit: true })];
    const f = detectMisconceptions(e)[0];
    expect(f.status).toBe('recurring');
    expect(f.correctSinceLast).toBe(0);
  });
});
