import type { Concept, Question, Subject, SubjectId } from '../types';
import { geometryConcepts } from './curriculum/geometry';
import { algebraConcepts } from './curriculum/algebra';
import { historyConcepts } from './curriculum/history';
import { geometryQuestions } from './questions/geometry';
import { algebraQuestions } from './questions/algebra';
import { historyQuestions } from './questions/history';
export { misconceptions, misconceptionById } from './misconceptions';

export const subjects: Subject[] = [
  { id: 'geometry', title: 'Geometry', description: 'Angles, triangles, transformations, similarity, and coordinate geometry.', color: '#5b8cff' },
  { id: 'algebra', title: 'Algebra Foundations', description: 'Expressions, equations, proportional reasoning, and linear functions.', color: '#2dd4bf' },
  { id: 'history', title: 'Modern World History', description: 'Demonstration module: causation and the First World War.', color: '#c084fc' },
];

export const subjectById = Object.fromEntries(subjects.map((s) => [s.id, s])) as Record<SubjectId, Subject>;

export const concepts: Concept[] = [...algebraConcepts, ...geometryConcepts, ...historyConcepts];
export const conceptById: Record<string, Concept> = Object.fromEntries(concepts.map((c) => [c.id, c]));

export const questions: Question[] = [...algebraQuestions, ...geometryQuestions, ...historyQuestions];
export const questionById: Record<string, Question> = Object.fromEntries(questions.map((q) => [q.id, q]));

export const questionsByConcept: Record<string, Question[]> = {};
for (const q of questions) (questionsByConcept[q.conceptId] ??= []).push(q);

/** Misconception ids a question gives the student an opportunity to display. */
export function questionOpportunities(q: Question): string[] {
  const ids = new Set<string>();
  q.choices?.forEach((c) => c.misconceptionId && ids.add(c.misconceptionId));
  q.numericMisconceptions?.forEach((n) => ids.add(n.misconceptionId));
  return [...ids];
}
