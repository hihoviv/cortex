import { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState, type Dispatch, type ReactNode } from 'react';
import type { AppState, MasteryRecord, MisconceptionFinding, Workspace } from '../types';
import { concepts } from '../data';
import { computeMastery } from '../engine/mastery';
import { activeMisconceptionConcepts, detectMisconceptions } from '../engine/misconceptions';
import { loadState, saveState } from './persistence';
import { reducer, type Action } from './reducer';
import { initialState, priorsFor } from './workspace';

export interface Derived {
  mastery: Record<string, MasteryRecord & { lower: number }>;
  findings: MisconceptionFinding[];
  now: number;
}

interface Ctx {
  state: AppState;
  ws: Workspace;
  dispatch: Dispatch<Action>;
  derived: Derived;
  ready: boolean;
}

const CortexContext = createContext<Ctx | null>(null);

export function CortexProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const [ready, setReady] = useState(false);
  const hydrated = useRef(false);

  useEffect(() => {
    loadState()
      .then((s) => {
        if (s) dispatch({ type: 'HYDRATE', state: s });
      })
      .catch(() => {
        /* corrupted data: start fresh, keep the app usable */
      })
      .finally(() => {
        hydrated.current = true;
        setReady(true);
      });
  }, []);

  // Debounced persistence.
  useEffect(() => {
    if (!hydrated.current) return;
    const t = setTimeout(() => void saveState(state), 300);
    return () => clearTimeout(t);
  }, [state]);

  // Theme + motion classes on <html>.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.ui.theme === 'dark');
    document.documentElement.classList.toggle('reduce-motion', state.ui.reducedMotion);
  }, [state.ui.theme, state.ui.reducedMotion]);

  const ws = state.workspaces[state.activeWorkspaceId] ?? Object.values(state.workspaces)[0];

  // Recompute "now" each minute so retention/needs-review stays current.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  // Bump "now" when evidence changes so new answers are never "in the future".
  const evidenceLen = ws.evidence.length;
  useEffect(() => setNow(Date.now()), [evidenceLen, ws.id]);

  const derived = useMemo<Derived>(() => {
    const findings = detectMisconceptions(ws.evidence);
    const mastery = computeMastery({
      evidence: ws.evidence,
      conceptIds: concepts.map((c) => c.id),
      priors: priorsFor(ws.profile),
      now,
      activeMisconceptionConcepts: activeMisconceptionConcepts(findings),
    });
    return { mastery, findings, now };
  }, [ws.evidence, ws.profile, now]);

  const value = useMemo(() => ({ state, ws, dispatch, derived, ready }), [state, ws, derived, ready]);
  return <CortexContext.Provider value={value}>{children}</CortexContext.Provider>;
}

export function useCortex(): Ctx {
  const ctx = useContext(CortexContext);
  if (!ctx) throw new Error('useCortex must be used inside CortexProvider');
  return ctx;
}
