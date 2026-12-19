// Pure derivations used by Overview and Analytics. Everything is recomputed
// from the evidence log, so charts can never disagree with the mastery engine.
import type { Evidence, Session, SubjectId, Workspace } from '../types';
import { concepts, conceptById } from '../data';
import { computeMastery, retention } from '../engine/mastery';
import { activeMisconceptionConcepts, detectMisconceptions } from '../engine/misconceptions';
import { priorsFor } from '../store/workspace';

export const DAY = 86_400_000;

export function endOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

export function dayStarts(days: number, now: number): number[] {
  const end = endOfDay(now);
  return Array.from({ length: days }, (_, i) => end - (days - 1 - i) * DAY);
}

export interface MasteryPoint {
  ts: number;
  label: string;
  geometry?: number;
  algebra?: number;
  history?: number;
  overall: number;
  mastered: number;
}

const label = (ts: number) => new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

/** Average mastery estimate per subject at the end of each day (replays evidence up to that day). */
export function masteryOverTime(ws: Workspace, days: number, now: number, subjects: SubjectId[]): MasteryPoint[] {
  const priors = priorsFor(ws.profile);
  const ids = concepts.filter((c) => subjects.includes(c.subject)).map((c) => c.id);
  const sorted = [...ws.evidence].sort((a, b) => a.ts - b.ts);
  // Evaluate every other day for long ranges to keep this cheap.
  const step = days > 45 ? 3 : 1;
  const points: MasteryPoint[] = [];
  const ends = dayStarts(days, now).filter((_, i, arr) => (arr.length - 1 - i) % step === 0);
  for (const end of ends) {
    const ev = sorted.filter((e) => e.ts <= end);
    const findings = detectMisconceptions(ev);
    const m = computeMastery({ evidence: ev, conceptIds: ids, priors, now: Math.min(end, now), activeMisconceptionConcepts: activeMisconceptionConcepts(findings) });
    const pt: MasteryPoint = { ts: end, label: label(end), overall: 0, mastered: 0 };
    for (const s of subjects) {
      const sIds = ids.filter((id) => conceptById[id].subject === s);
      if (sIds.length) pt[s] = round(avg(sIds.map((id) => m[id].p)));
    }
    pt.overall = round(avg(ids.map((id) => m[id].p)));
    pt.mastered = ids.filter((id) => m[id].status === 'mastered').length;
    points.push(pt);
  }
  return points;
}

export interface FindingPoint {
  ts: number;
  label: string;
  single: number;
  recurring: number;
  resolving: number;
  resolved: number;
}

export function findingsOverTime(evidence: Evidence[], days: number, now: number): FindingPoint[] {
  const sorted = [...evidence].sort((a, b) => a.ts - b.ts);
  return dayStarts(days, now).map((end) => {
    const f = detectMisconceptions(sorted.filter((e) => e.ts <= end));
    const count = (s: string) => f.filter((x) => x.status === s).length;
    return { ts: end, label: label(end), single: count('single'), recurring: count('recurring'), resolving: count('resolving'), resolved: count('resolved') };
  });
}

export interface ActivityPoint {
  ts: number;
  label: string;
  diagnostic: number;
  practice: number;
  lesson: number;
  review: number;
  correct: number;
  total: number;
  accuracy: number | null;
}

export function activityByDay(evidence: Evidence[], days: number, now: number): ActivityPoint[] {
  return dayStarts(days, now).map((end) => {
    const start = end - DAY + 1;
    const ev = evidence.filter((e) => e.ts >= start && e.ts <= end);
    const by = (s: string) => ev.filter((e) => e.source === s).length;
    const correct = ev.filter((e) => e.correct).length;
    return { ts: end, label: label(end), diagnostic: by('diagnostic'), practice: by('practice'), lesson: by('lesson'), review: by('review'), correct, total: ev.length, accuracy: ev.length ? round(correct / ev.length) : null };
  });
}

export interface CalibrationRow {
  level: 1 | 2 | 3;
  name: string;
  count: number;
  accuracy: number | null;
}

export function calibration(evidence: Evidence[]): CalibrationRow[] {
  const names = { 1: 'Guessing', 2: 'Somewhat sure', 3: 'Sure' } as const;
  return ([1, 2, 3] as const).map((level) => {
    const ev = evidence.filter((e) => e.confidence === level);
    return { level, name: names[level], count: ev.length, accuracy: ev.length ? round(ev.filter((e) => e.correct).length / ev.length) : null };
  });
}

export interface RetentionRow {
  conceptId: string;
  title: string;
  retention: number;
  daysSince: number;
  stability: number;
}

export function retentionRows(mastery: Record<string, { evidenceCount: number; lastTs?: number; stabilityDays: number }>, now: number, subjects: SubjectId[]): RetentionRow[] {
  return Object.entries(mastery)
    .filter(([id, m]) => m.evidenceCount > 0 && m.lastTs && subjects.includes(conceptById[id]?.subject))
    .map(([id, m]) => {
      const daysSince = (now - (m.lastTs ?? now)) / DAY;
      return { conceptId: id, title: conceptById[id].title, retention: round(retention(daysSince, m.stabilityDays)), daysSince: Math.round(daysSince), stability: Math.round(m.stabilityDays * 10) / 10 };
    })
    .sort((a, b) => a.retention - b.retention);
}

/** Consecutive days (ending today or yesterday) with at least one answer. */
export function streak(evidence: Evidence[], now: number): number {
  const days = new Set(evidence.map((e) => Math.floor((endOfDay(e.ts) - 1) / DAY)));
  let d = Math.floor((endOfDay(now) - 1) / DAY);
  if (!days.has(d)) d -= 1;
  let n = 0;
  while (days.has(d)) {
    n++;
    d--;
  }
  return n;
}

export function minutesInRange(sessions: Session[], from: number, to: number): number {
  return Math.round(sessions.filter((s) => s.startedAt >= from && s.startedAt <= to).reduce((sum, s) => sum + Math.max(0, s.endedAt - s.startedAt), 0) / 60000);
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const round = (x: number) => Math.round(x * 1000) / 1000;
