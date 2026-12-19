import type { MasteryStatus, MisconceptionStatus } from '../types';

/** CSS color (rgb var) per mastery status, shared by map, charts, and badges. */
export const STATUS_COLOR: Record<MasteryStatus, string> = {
  'not-started': 'var(--faint)',
  developing: 'var(--amber)',
  practicing: 'var(--accent)',
  mastered: 'var(--teal)',
  'needs-review': 'var(--violet)',
  misconception: 'var(--rose)',
};
export const statusRgb = (s: MasteryStatus, a = 1) => `rgb(${STATUS_COLOR[s]} / ${a})`;

export const FINDING_COLOR: Record<MisconceptionStatus, string> = {
  single: 'var(--amber)',
  recurring: 'var(--rose)',
  resolving: 'var(--accent)',
  resolved: 'var(--teal)',
};

export const STATUS_ORDER: MasteryStatus[] = ['misconception', 'needs-review', 'developing', 'practicing', 'mastered', 'not-started'];
