import type { Concept } from '../types';

export type ConceptIndex = Record<string, Concept>;

/** All prerequisites (transitively) of a concept, nearest first. */
export function ancestors(id: string, index: ConceptIndex): string[] {
  const out: string[] = [];
  const seen = new Set<string>([id]);
  const queue = [...(index[id]?.prerequisites ?? [])];
  while (queue.length) {
    const next = queue.shift()!;
    if (seen.has(next) || !index[next]) continue;
    seen.add(next);
    out.push(next);
    queue.push(...index[next].prerequisites);
  }
  return out;
}

/** Concepts that directly list `id` as a prerequisite. */
export function dependents(id: string, index: ConceptIndex): string[] {
  return Object.values(index)
    .filter((c) => c.prerequisites.includes(id))
    .map((c) => c.id);
}

/** All concepts that (transitively) depend on `id`. */
export function descendants(id: string, index: ConceptIndex): string[] {
  const out: string[] = [];
  const seen = new Set<string>([id]);
  const queue = dependents(id, index);
  while (queue.length) {
    const next = queue.shift()!;
    if (seen.has(next)) continue;
    seen.add(next);
    out.push(next);
    queue.push(...dependents(next, index));
  }
  return out;
}

/** Topological order (prerequisites before dependents). Throws on cycles. */
export function topoSort(ids: string[], index: ConceptIndex): string[] {
  const set = new Set(ids);
  const visited = new Set<string>();
  const visiting = new Set<string>();
  const out: string[] = [];
  const visit = (id: string) => {
    if (visited.has(id)) return;
    if (visiting.has(id)) throw new Error(`Cycle detected at ${id}`);
    visiting.add(id);
    for (const p of index[id]?.prerequisites ?? []) if (set.has(p)) visit(p);
    visiting.delete(id);
    visited.add(id);
    out.push(id);
  };
  // Stable: visit in the given order.
  ids.forEach(visit);
  return out;
}

/** Depth = longest prerequisite chain below a concept (0 for foundations). */
export function depthMap(index: ConceptIndex): Record<string, number> {
  const memo: Record<string, number> = {};
  const depth = (id: string, stack: Set<string>): number => {
    if (memo[id] !== undefined) return memo[id];
    if (stack.has(id)) throw new Error(`Cycle detected at ${id}`);
    stack.add(id);
    const prereqs = (index[id]?.prerequisites ?? []).filter((p) => index[p]);
    const d = prereqs.length ? 1 + Math.max(...prereqs.map((p) => depth(p, stack))) : 0;
    stack.delete(id);
    memo[id] = d;
    return d;
  };
  Object.keys(index).forEach((id) => depth(id, new Set()));
  return memo;
}

/**
 * Layered layout for the knowledge map: columns by depth, rows ordered by
 * subject and then by the barycenter of prerequisites to reduce crossings.
 */
export function layeredLayout(
  index: ConceptIndex,
  opts: { colWidth?: number; rowHeight?: number; subjectOrder?: string[] } = {},
): Record<string, { x: number; y: number }> {
  const colWidth = opts.colWidth ?? 250;
  const rowHeight = opts.rowHeight ?? 96;
  const order = opts.subjectOrder ?? ['algebra', 'geometry', 'history'];
  const depths = depthMap(index);
  const columns: string[][] = [];
  for (const id of Object.keys(index)) (columns[depths[id]] ??= []).push(id);

  const rowOf: Record<string, number> = {};
  columns.forEach((col, ci) => {
    col.sort((a, b) => {
      const sa = order.indexOf(index[a].subject);
      const sb = order.indexOf(index[b].subject);
      if (sa !== sb) return sa - sb;
      const bary = (id: string) => {
        const ps = index[id].prerequisites.filter((p) => rowOf[p] !== undefined);
        return ps.length ? ps.reduce((s, p) => s + rowOf[p], 0) / ps.length : 0;
      };
      return ci === 0 ? a.localeCompare(b) : bary(a) - bary(b);
    });
    col.forEach((id, ri) => (rowOf[id] = ri));
  });

  const maxRows = Math.max(...columns.map((c) => c.length));
  const pos: Record<string, { x: number; y: number }> = {};
  columns.forEach((col, ci) => {
    const offset = ((maxRows - col.length) * rowHeight) / 2;
    col.forEach((id, ri) => (pos[id] = { x: ci * colWidth, y: offset + ri * rowHeight }));
  });
  return pos;
}
