import { get, set, del } from 'idb-keyval';
import type { AppState, Workspace } from '../types';
import { SCHEMA_VERSION } from '../types';

const KEY = 'cortex-state-v1';

export async function loadState(): Promise<AppState | null> {
  try {
    const raw = (await get(KEY)) as unknown;
    if (raw) return migrate(raw);
  } catch {
    /* IndexedDB unavailable (private mode) – fall back below */
  }
  try {
    const ls = localStorage.getItem(KEY);
    if (ls) return migrate(JSON.parse(ls));
  } catch {
    /* ignore */
  }
  return null;
}

export async function saveState(state: AppState): Promise<void> {
  try {
    await set(KEY, state);
  } catch {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full or unavailable */
    }
  }
}

export async function clearState(): Promise<void> {
  try {
    await del(KEY);
  } catch {
    /* ignore */
  }
  localStorage.removeItem(KEY);
}

/** Upgrade older persisted data. Version 1 is the first schema; add steps here. */
export function migrate(raw: unknown): AppState {
  const s = raw as AppState;
  if (!s || typeof s !== 'object' || !s.workspaces) throw new Error('Unrecognized data');
  if ((s.schemaVersion ?? 0) > SCHEMA_VERSION) throw new Error('This data was created by a newer version of CORTEX.');
  return { ...s, schemaVersion: SCHEMA_VERSION };
}

export interface ExportFile {
  app: 'cortex';
  schemaVersion: number;
  exportedAt: string;
  workspace: Workspace;
}

export function exportWorkspace(ws: Workspace): string {
  const file: ExportFile = { app: 'cortex', schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), workspace: ws };
  return JSON.stringify(file, null, 2);
}

export function parseImport(text: string): Workspace {
  let data: ExportFile;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('The file is not valid JSON.');
  }
  if (data?.app !== 'cortex' || !data.workspace) throw new Error('This is not a CORTEX export file.');
  if (data.schemaVersion > SCHEMA_VERSION) throw new Error('This export comes from a newer version of CORTEX.');
  const ws = data.workspace as Partial<Workspace> & Pick<Workspace, 'id' | 'name' | 'profile' | 'evidence' | 'sessions' | 'notes'>;
  const required: (keyof Workspace)[] = ['id', 'name', 'profile', 'evidence', 'sessions', 'notes'];
  for (const k of required) if (ws[k] === undefined) throw new Error(`The export is missing "${k}".`);
  if (!Array.isArray(ws.evidence)) throw new Error('Evidence must be a list.');
  return {
    ...ws,
    diagnostics: ws.diagnostics ?? [],
    path: ws.path ?? null,
    flashcards: ws.flashcards ?? {},
    lessons: ws.lessons ?? {},
    notifications: ws.notifications ?? [],
    onboarded: true,
    kind: 'personal',
    createdAt: ws.createdAt ?? Date.now(),
  };
}
