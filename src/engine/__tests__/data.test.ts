import { describe, expect, it } from 'vitest';
import { concepts, conceptById, misconceptions, questions, questionById, questionOpportunities } from '../../data';
import { depthMap, topoSort } from '../graph';

describe('curriculum integrity', () => {
  it('has unique ids', () => {
    expect(new Set(concepts.map((c) => c.id)).size).toBe(concepts.length);
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length);
    expect(new Set(misconceptions.map((m) => m.id)).size).toBe(misconceptions.length);
  });

  it('references only existing prerequisites and forms a DAG', () => {
    for (const c of concepts) for (const p of c.prerequisites) expect(conceptById[p], `${c.id} → ${p}`).toBeDefined();
    expect(() => topoSort(concepts.map((c) => c.id), conceptById)).not.toThrow();
    expect(() => depthMap(conceptById)).not.toThrow();
  });

  it('gives every concept at least two questions', () => {
    for (const c of concepts) expect(questions.filter((q) => q.conceptId === c.id).length, c.id).toBeGreaterThanOrEqual(2);
  });

  it('has valid answers and misconception links on every question', () => {
    for (const q of questions) {
      expect(conceptById[q.conceptId], q.id).toBeDefined();
      expect(q.hints.length, q.id).toBeGreaterThan(0);
      if (q.type === 'numeric') {
        expect(typeof q.answer, q.id).toBe('number');
        for (const n of q.numericMisconceptions ?? []) {
          expect(Math.abs(n.value - Number(q.answer)), `${q.id} misconception equals answer`).toBeGreaterThan(q.tolerance ?? 0.001);
        }
      } else {
        expect(q.choices?.some((c) => c.id === q.answer), q.id).toBe(true);
        const correct = q.choices!.find((c) => c.id === q.answer)!;
        expect(correct.misconceptionId, `${q.id}: correct choice tagged with misconception`).toBeUndefined();
      }
      for (const mid of questionOpportunities(q)) expect(misconceptions.some((m) => m.id === mid), `${q.id} → ${mid}`).toBe(true);
    }
  });

  it('links every misconception to a concept and an existing review question that offers it', () => {
    for (const m of misconceptions) {
      expect(conceptById[m.conceptId], m.id).toBeDefined();
      const q = questionById[m.reviewQuestionId];
      expect(q, `${m.id} review ${m.reviewQuestionId}`).toBeDefined();
      expect(questionOpportunities(q), `${m.id} review question does not offer it`).toContain(m.id);
    }
  });

  it('gives every misconception at least two opportunity items (needed to detect recurrence)', () => {
    const thin = misconceptions.filter((m) => questions.filter((q) => questionOpportunities(q).includes(m.id)).length < 2).map((m) => m.id);
    expect(thin).toEqual([]);
  });
});
