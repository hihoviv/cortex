import type { Evidence } from '../../types';

let n = 0;
export function ev(partial: Partial<Evidence> & { conceptId: string; correct: boolean }): Evidence {
  n += 1;
  return {
    id: `e${n}`,
    ts: partial.ts ?? n * 1000,
    questionId: partial.questionId ?? `q${n}`,
    confidence: 3,
    hintsUsed: 0,
    difficulty: 2,
    source: 'practice',
    response: 'x',
    opportunities: [],
    ...partial,
  };
}

/** Deterministic PRNG (mulberry32) so evaluations are reproducible. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
