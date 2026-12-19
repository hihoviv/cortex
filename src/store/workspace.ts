import type { AppState, Profile, Workspace } from '../types';
import { SCHEMA_VERSION } from '../types';
import { concepts } from '../data';
import { MASTERY_PARAMS } from '../engine/mastery';
import { uid } from '../lib/id';

export const defaultProfile = (): Profile => ({
  displayName: 'Student',
  gradeLevel: 9,
  subjects: ['geometry', 'algebra'],
  goals: [],
  targetConcepts: [],
  familiarity: { geometry: 0, algebra: 1, history: 0 },
  minutesPerDay: 30,
  preferredActivities: ['lesson', 'practice'],
});

export function emptyWorkspace(name = 'My workspace', profile: Profile = defaultProfile()): Workspace {
  return {
    id: uid('ws'),
    name,
    kind: 'personal',
    createdAt: Date.now(),
    onboarded: false,
    profile,
    evidence: [],
    sessions: [],
    diagnostics: [],
    path: null,
    notes: [],
    flashcards: {},
    lessons: {},
    notifications: [],
  };
}

export function initialState(): AppState {
  const ws = emptyWorkspace();
  return {
    schemaVersion: SCHEMA_VERSION,
    activeWorkspaceId: ws.id,
    workspaces: { [ws.id]: ws },
    ui: { theme: 'dark', sidebarCollapsed: false, reducedMotion: false },
  };
}

/** Priors per concept from self-reported subject familiarity. */
export function priorsFor(profile: Profile): Record<string, number> {
  const out: Record<string, number> = {};
  for (const c of concepts) {
    const level = profile.familiarity[c.subject] ?? 0;
    out[c.id] = MASTERY_PARAMS.familiarityPrior[level];
  }
  return out;
}
