import type { AppNotification, AppState, DiagnosticRecord, Evidence, FlashcardState, LearningPath, Note, PathItem, Profile, Session, Workspace } from '../types';
import { conceptById, concepts, misconceptionById } from '../data';
import { buildDemoWorkspace } from '../data/demo';
import { computeMastery } from '../engine/mastery';
import { activeMisconceptionConcepts, detectMisconceptions } from '../engine/misconceptions';
import { uid } from '../lib/id';
import { emptyWorkspace, initialState, priorsFor } from './workspace';

export type Action =
  | { type: 'HYDRATE'; state: AppState }
  | { type: 'SET_THEME'; theme: 'dark' | 'light' }
  | { type: 'TOGGLE_SIDEBAR' }
  | { type: 'SET_REDUCED_MOTION'; value: boolean }
  | { type: 'SWITCH_WORKSPACE'; id: string }
  | { type: 'COMPLETE_ONBOARDING'; profile: Profile; name?: string }
  | { type: 'CREATE_WORKSPACE'; name: string }
  | { type: 'LOAD_DEMO' }
  | { type: 'ADD_EVIDENCE'; evidence: Evidence[] }
  | { type: 'ADD_SESSION'; session: Session }
  | { type: 'ADD_DIAGNOSTIC'; record: DiagnosticRecord }
  | { type: 'SET_PATH'; path: LearningPath }
  | { type: 'SET_PATH_ITEMS'; items: PathItem[] }
  | { type: 'UPSERT_NOTE'; note: Note }
  | { type: 'DELETE_NOTE'; id: string }
  | { type: 'FLASHCARD'; cardId: string; state: FlashcardState }
  | { type: 'LESSON_PROGRESS'; conceptId: string; stepsDone: number; completed?: boolean }
  | { type: 'NOTIFY'; title: string; body: string; link?: string }
  | { type: 'MARK_ALL_READ' }
  | { type: 'UPDATE_PROFILE'; profile: Partial<Profile> }
  | { type: 'RENAME_WORKSPACE'; name: string }
  | { type: 'RESET_WORKSPACE' }
  | { type: 'DELETE_WORKSPACE'; id: string }
  | { type: 'IMPORT_WORKSPACE'; workspace: Workspace };

const note = (title: string, body: string, link?: string): AppNotification => ({ id: uid('nt'), ts: Date.now(), title, body, read: false, link });

function updateActive(state: AppState, fn: (ws: Workspace) => Workspace): AppState {
  const ws = state.workspaces[state.activeWorkspaceId];
  if (!ws) return state;
  return { ...state, workspaces: { ...state.workspaces, [ws.id]: fn(ws) } };
}

/** Compare before/after evidence and produce notifications for meaningful changes. */
function changeNotifications(ws: Workspace, added: Evidence[]): AppNotification[] {
  const now = Date.now();
  const ids = concepts.map((c) => c.id);
  const priors = priorsFor(ws.profile);
  const beforeF = detectMisconceptions(ws.evidence);
  const afterEvidence = [...ws.evidence, ...added];
  const afterF = detectMisconceptions(afterEvidence);
  const before = computeMastery({ evidence: ws.evidence, conceptIds: ids, priors, now, activeMisconceptionConcepts: activeMisconceptionConcepts(beforeF) });
  const after = computeMastery({ evidence: afterEvidence, conceptIds: ids, priors, now, activeMisconceptionConcepts: activeMisconceptionConcepts(afterF) });
  const out: AppNotification[] = [];
  const prevStatus = new Map(beforeF.map((f) => [f.misconceptionId, f.status]));
  for (const f of afterF) {
    const prev = prevStatus.get(f.misconceptionId);
    const name = misconceptionById[f.misconceptionId]?.name ?? f.misconceptionId;
    if (f.status === 'recurring' && prev !== 'recurring') out.push(note(`Pattern noticed: ${name}`, `Seen on ${f.distinctQuestions} different items. This is a tentative observation — open the lab to investigate.`, `#/lab?m=${f.misconceptionId}`));
    if (f.status === 'resolved' && prev && prev !== 'resolved') out.push(note(`Pattern resolved: ${name}`, 'Recent answers on related items have been consistently correct.', `#/lab?m=${f.misconceptionId}`));
  }
  for (const id of new Set(added.map((e) => e.conceptId))) {
    if (after[id].status === 'mastered' && before[id].status !== 'mastered') out.push(note(`Concept mastered: ${conceptById[id].title}`, `Estimate ${Math.round(after[id].p * 100)}% across ${after[id].evidenceCount} answers.`, `#/map?concept=${id}`));
  }
  return out;
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'HYDRATE':
      return action.state;
    case 'SET_THEME':
      return { ...state, ui: { ...state.ui, theme: action.theme } };
    case 'TOGGLE_SIDEBAR':
      return { ...state, ui: { ...state.ui, sidebarCollapsed: !state.ui.sidebarCollapsed } };
    case 'SET_REDUCED_MOTION':
      return { ...state, ui: { ...state.ui, reducedMotion: action.value } };
    case 'SWITCH_WORKSPACE':
      return state.workspaces[action.id] ? { ...state, activeWorkspaceId: action.id } : state;
    case 'CREATE_WORKSPACE': {
      const ws = emptyWorkspace(action.name);
      return { ...state, activeWorkspaceId: ws.id, workspaces: { ...state.workspaces, [ws.id]: ws } };
    }
    case 'COMPLETE_ONBOARDING':
      return updateActive(state, (ws) => ({
        ...ws,
        name: action.name ?? ws.name,
        profile: action.profile,
        onboarded: true,
        path: null,
        notifications: [note('Workspace ready', 'Start with a short diagnostic so CORTEX can map what you already know.', '#/diagnostics'), ...ws.notifications],
      }));
    case 'LOAD_DEMO': {
      const demo = buildDemoWorkspace();
      return { ...state, activeWorkspaceId: demo.id, workspaces: { ...state.workspaces, [demo.id]: demo } };
    }
    case 'ADD_EVIDENCE':
      return updateActive(state, (ws) => {
        const notes = changeNotifications(ws, action.evidence);
        return { ...ws, evidence: [...ws.evidence, ...action.evidence], notifications: [...notes, ...ws.notifications].slice(0, 60) };
      });
    case 'ADD_SESSION':
      return updateActive(state, (ws) => ({ ...ws, sessions: [...ws.sessions, action.session] }));
    case 'ADD_DIAGNOSTIC':
      return updateActive(state, (ws) => ({ ...ws, diagnostics: [...ws.diagnostics, action.record] }));
    case 'SET_PATH':
      return updateActive(state, (ws) => ({ ...ws, path: action.path }));
    case 'SET_PATH_ITEMS':
      return updateActive(state, (ws) => (ws.path ? { ...ws, path: { ...ws.path, items: action.items } } : ws));
    case 'UPSERT_NOTE':
      return updateActive(state, (ws) => {
        const exists = ws.notes.some((n) => n.id === action.note.id);
        return { ...ws, notes: exists ? ws.notes.map((n) => (n.id === action.note.id ? action.note : n)) : [action.note, ...ws.notes] };
      });
    case 'DELETE_NOTE':
      return updateActive(state, (ws) => ({ ...ws, notes: ws.notes.filter((n) => n.id !== action.id) }));
    case 'FLASHCARD':
      return updateActive(state, (ws) => ({ ...ws, flashcards: { ...ws.flashcards, [action.cardId]: action.state } }));
    case 'LESSON_PROGRESS':
      return updateActive(state, (ws) => {
        const prev = ws.lessons[action.conceptId];
        return {
          ...ws,
          lessons: {
            ...ws.lessons,
            [action.conceptId]: { stepsDone: Math.max(prev?.stepsDone ?? 0, action.stepsDone), completedAt: action.completed ? Date.now() : prev?.completedAt },
          },
        };
      });
    case 'NOTIFY':
      return updateActive(state, (ws) => ({ ...ws, notifications: [note(action.title, action.body, action.link), ...ws.notifications].slice(0, 60) }));
    case 'MARK_ALL_READ':
      return updateActive(state, (ws) => ({ ...ws, notifications: ws.notifications.map((n) => ({ ...n, read: true })) }));
    case 'UPDATE_PROFILE':
      return updateActive(state, (ws) => ({ ...ws, profile: { ...ws.profile, ...action.profile } }));
    case 'RENAME_WORKSPACE':
      return updateActive(state, (ws) => ({ ...ws, name: action.name }));
    case 'RESET_WORKSPACE':
      return updateActive(state, (ws) => {
        if (ws.kind === 'demo') return buildDemoWorkspace();
        const fresh = emptyWorkspace(ws.name, ws.profile);
        return { ...fresh, id: ws.id, onboarded: true };
      });
    case 'DELETE_WORKSPACE': {
      const rest = { ...state.workspaces };
      delete rest[action.id];
      const ids = Object.keys(rest);
      if (!ids.length) return initialState();
      return { ...state, workspaces: rest, activeWorkspaceId: state.activeWorkspaceId === action.id ? ids[0] : state.activeWorkspaceId };
    }
    case 'IMPORT_WORKSPACE': {
      const ws = { ...action.workspace, id: state.workspaces[action.workspace.id] ? uid('ws') : action.workspace.id };
      return { ...state, activeWorkspaceId: ws.id, workspaces: { ...state.workspaces, [ws.id]: ws } };
    }
    default:
      return state;
  }
}
