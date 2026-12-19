import type { ActivityKind, LearningPath, MasteryRecord, MisconceptionFinding, PathItem } from '../types';
import { ancestors, descendants, topoSort, type ConceptIndex } from './graph';
import { uid } from '../lib/id';

/**
 * Learning path generator
 * -----------------------
 * 1. Targets: goal concepts that are not yet mastered, concepts with a
 *    recurring misconception, and concepts that need review.
 * 2. For every target, walk down the prerequisite graph and pull in each
 *    prerequisite whose effective mastery is below READY (0.6). A concept is
 *    only scheduled after the weak prerequisites it depends on.
 * 3. Each concept gets one activity whose kind follows from the evidence:
 *    misconception repair › review › new lesson › practice.
 * 4. Priority mixes how many targets a concept unblocks, the mastery gap,
 *    misconceptions, and review urgency; the order respects prerequisites.
 * 5. Activities are packed into days using the student's daily minutes.
 */
export const PATH_PARAMS = { ready: 0.6, maxItems: 12 };

export interface PathInput {
  index: ConceptIndex;
  mastery: Record<string, MasteryRecord>;
  findings: MisconceptionFinding[];
  goals: string[];
  minutesPerDay: number;
  preferredActivities?: string[];
  subjects?: string[];
  now: number;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function generatePath(input: PathInput): LearningPath {
  const { index, mastery } = input;
  const m = (id: string) => mastery[id];
  const eff = (id: string) => m(id)?.effective ?? 0.2;
  const recurring = input.findings.filter((f) => f.status === 'recurring' || f.status === 'resolving');
  const misconceptionFor = new Map(recurring.map((f) => [f.conceptId, f]));

  const inSubjects = (id: string) => !input.subjects?.length || input.subjects.includes(index[id]?.subject);
  const targets = new Set<string>();
  for (const g of input.goals) if (index[g] && m(g)?.status !== 'mastered') targets.add(g);
  for (const f of recurring) if (index[f.conceptId]) targets.add(f.conceptId);
  for (const [id, rec] of Object.entries(mastery)) if (rec.status === 'needs-review' && inSubjects(id)) targets.add(id);
  // Fallback: if nothing is targeted, aim at the frontier — concepts whose prerequisites are ready.
  if (targets.size === 0) {
    const frontier = Object.keys(index)
      .filter((id) => inSubjects(id) && m(id)?.status !== 'mastered')
      .filter((id) => index[id].prerequisites.every((p) => eff(p) >= PATH_PARAMS.ready))
      .sort((a, b) => index[a].difficulty - index[b].difficulty)
      .slice(0, 3);
    frontier.forEach((id) => targets.add(id));
  }

  // Collect weak prerequisites, remembering which target pulled each one in.
  const needed = new Map<string, Set<string>>();
  const add = (id: string, because: string) => (needed.get(id) ?? needed.set(id, new Set()).get(id)!).add(because);
  for (const t of targets) {
    add(t, t);
    for (const a of ancestors(t, index)) if (eff(a) < PATH_PARAMS.ready && m(a)?.status !== 'mastered') add(a, t);
  }

  const items: PathItem[] = [];
  for (const [id, because] of needed) {
    const rec = m(id);
    const reasons: string[] = [];
    const finding = misconceptionFor.get(id);
    let kind: ActivityKind;
    if (finding) {
      kind = 'misconception';
      reasons.push(`A recurring pattern was detected here (${finding.occurrences.length} of ${finding.opportunities} opportunities).`);
    } else if (rec?.status === 'needs-review') {
      kind = 'review';
      reasons.push(`It has been a while since you practiced this; your estimate has faded to ${pct(rec.effective)}.`);
    } else if (!rec || rec.evidenceCount === 0 || rec.p < 0.4) {
      kind = 'lesson';
      reasons.push(rec && rec.evidenceCount > 0 ? `Current estimate is ${pct(rec.p)} — a guided lesson rebuilds the idea.` : 'No evidence yet — start with the guided lesson.');
    } else {
      kind = 'practice';
      reasons.push(`Current estimate is ${pct(rec.p)}; targeted practice should move it toward mastery.`);
    }
    const blockedTargets = [...because].filter((t) => t !== id);
    if (blockedTargets.length) {
      reasons.unshift(`${index[blockedTargets[0]].title} depends on this${blockedTargets.length > 1 ? ` (and ${blockedTargets.length - 1} more)` : ''}, and your estimate here is ${pct(eff(id))}.`);
    }
    if (input.goals.includes(id)) reasons.push('This is one of your goals.');

    const unblocks = descendants(id, index).filter((d) => needed.has(d)).length;
    const priority =
      unblocks * 2 +
      (1 - eff(id)) * 3 +
      (finding ? 3 : 0) +
      (kind === 'review' ? 1.5 : 0) +
      (input.goals.includes(id) ? 1 : 0) +
      (input.preferredActivities?.includes(kind) ? 0.5 : 0);

    const base = index[id].estMinutes;
    const minutes = kind === 'lesson' ? base : kind === 'misconception' ? Math.round(base * 0.8) : kind === 'review' ? Math.max(8, Math.round(base * 0.5)) : Math.round(base * 0.7);
    items.push({ id: uid('pi'), conceptId: id, kind, minutes, reasons, priority, status: 'pending', day: 0, misconceptionId: finding?.misconceptionId });
  }

  const ordered = orderRespectingPrereqs(items, index).slice(0, PATH_PARAMS.maxItems);
  scheduleDays(ordered, input.minutesPerDay);
  return { generatedAt: input.now, items: ordered, minutesPerDay: input.minutesPerDay, targets: [...targets] };
}

/** Highest priority first, but never before a prerequisite that is also in the path. */
export function orderRespectingPrereqs(items: PathItem[], index: ConceptIndex): PathItem[] {
  const ids = new Set(items.map((i) => i.conceptId));
  const remaining = [...items].sort((a, b) => b.priority - a.priority);
  const done = new Set<string>();
  const out: PathItem[] = [];
  while (remaining.length) {
    const i = remaining.findIndex((it) => ancestors(it.conceptId, index).every((a) => !ids.has(a) || done.has(a)));
    const pick = i === -1 ? 0 : i; // i === -1 only on malformed graphs
    const [it] = remaining.splice(pick, 1);
    out.push(it);
    done.add(it.conceptId);
  }
  // Sanity: confirm topological consistency.
  topoSort(out.map((o) => o.conceptId), index);
  return out;
}

export function scheduleDays(items: PathItem[], minutesPerDay: number): void {
  let day = 0;
  let used = 0;
  for (const it of items) {
    if (it.status === 'done') continue;
    if (used > 0 && used + it.minutes > minutesPerDay) {
      day += 1;
      used = 0;
    }
    it.day = day;
    used += it.minutes;
  }
}

/** Whether moving item `from` to position `to` keeps every prerequisite before its dependents. */
export function canMove(items: PathItem[], from: number, to: number, index: ConceptIndex): { ok: boolean; reason?: string } {
  if (to < 0 || to >= items.length) return { ok: false, reason: 'Already at the edge of the path.' };
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  const pos = new Map(next.map((it, i) => [it.conceptId, i]));
  for (const it of next) {
    for (const a of ancestors(it.conceptId, index)) {
      const pa = pos.get(a);
      if (pa !== undefined && pa > pos.get(it.conceptId)!) {
        return { ok: false, reason: `${index[it.conceptId].title} needs ${index[a].title} first.` };
      }
    }
  }
  return { ok: true };
}

export function moveItem(items: PathItem[], from: number, to: number, minutesPerDay: number): PathItem[] {
  const next = items.map((i) => ({ ...i }));
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  scheduleDays(next, minutesPerDay);
  return next;
}
