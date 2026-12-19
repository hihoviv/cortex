import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, X } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { navigate, type RouteId } from '../lib/router';
import { useCortex } from '../store/CortexProvider';
import type { MisconceptionFinding } from '../types';

interface Step {
  route: RouteId;
  params?: Record<string, string>;
  title: string;
  body: string;
  cue: string;
  /** Optional text for when the expected earlier step hasn't happened yet. */
  fallback?: { when: (findings: MisconceptionFinding[]) => boolean; body: string; cue: string };
}

export const TOUR_STEPS: Step[] = [
  {
    route: 'diagnostics',
    params: { preset: 'similarity', autoplay: '1' },
    title: 'A diagnostic that asks "why"',
    body: 'Maya (a fictional 9th-grader) takes the Similarity readiness check. Each question is picked for a stated reason: after a miss, CORTEX drills down into prerequisites instead of just marking her wrong.',
    cue: 'Press “Auto-play Maya’s answers”, or answer yourself. Then open the results.',
  },
  {
    route: 'lab',
    params: { m: 'mc-additive-proportion' },
    title: 'A specific misconception, with evidence',
    body: 'Maya’s earlier additive-reasoning answer looked like a one-off slip. The diagnostic showed the same pattern on different items, so it is now marked as recurring, with every supporting answer listed.',
    cue: 'Scroll the evidence, then try the targeted activity.',
    fallback: {
      when: (findings) => findings.find((f) => f.misconceptionId === 'mc-additive-proportion')?.status !== 'recurring',
      body: 'Right now this is still marked as a possible one-off slip: Maya’s earlier additive-reasoning answer has not repeated yet. The diagnostic in step 1 is what shows the same pattern on different questions.',
      cue: 'Go back to step 1 and press “Auto-play Maya’s answers” to watch it become recurring.',
    },
  },
  {
    route: 'map',
    params: { concept: 'geo-similarity', trace: '1' },
    title: 'The map shows the missing prerequisite',
    body: 'Triangle Similarity is selected. Highlighted edges trace its prerequisites: the weak link is Ratios & Proportions, not similarity itself.',
    cue: 'Click any node to see its evidence and why it is difficult.',
  },
  {
    route: 'path',
    params: { regenerate: '1' },
    title: 'A path that starts at the root cause',
    body: 'The generator schedules Proportions before Similarity and explains each recommendation. Items can only be reordered where prerequisites allow.',
    cue: 'Read the “why” under each step.',
  },
  {
    route: 'studio',
    params: { concept: 'alg-proportions' },
    title: 'A targeted, interactive lesson',
    body: 'The proportion explorer contrasts adding with multiplying. Hints are progressive, and the explain-it-yourself step uses an honest self-check instead of pretending to grade free text.',
    cue: 'Answer the check questions (or press “Fill Maya’s answer”).',
  },
  {
    route: 'overview',
    params: { delta: '1' },
    title: 'Evidence updates everything',
    body: 'Mastery estimates, the map, and recommendations all come from the same evidence log. The banner compares Maya’s estimates now with when the tour began.',
    cue: 'That’s the loop: diagnose → explain → plan → learn → re-measure.',
  },
];

interface TourCtx {
  active: boolean;
  step: number;
  start: () => void;
  go: (i: number) => void;
  exit: () => void;
  snapshot: Record<string, number> | null;
}

const Ctx = createContext<TourCtx | null>(null);

export function TourProvider({ children }: { children: ReactNode }) {
  const { dispatch, ws, derived } = useCortex();
  const [step, setStep] = useState(-1);
  const [snapshot, setSnapshot] = useState<Record<string, number> | null>(() => {
    try {
      return JSON.parse(sessionStorage.getItem('cortex-tour-snapshot') ?? 'null');
    } catch {
      return null;
    }
  });

  const go = useCallback((i: number) => {
    if (i < 0 || i >= TOUR_STEPS.length) return;
    setStep(i);
    const s = TOUR_STEPS[i];
    navigate(s.route, s.params);
  }, []);

  const start = useCallback(() => {
    dispatch({ type: 'LOAD_DEMO' });
    setSnapshot(null);
    sessionStorage.removeItem('cortex-tour-snapshot');
    setTimeout(() => go(0), 30);
  }, [dispatch, go]);

  const exit = useCallback(() => setStep(-1), []);

  // Capture the "before" estimates once the fresh demo workspace is active.
  useEffect(() => {
    if (step >= 0 && !snapshot && ws.id === 'demo') {
      const snap = Object.fromEntries(Object.entries(derived.mastery).map(([k, v]) => [k, v.p]));
      setSnapshot(snap);
      sessionStorage.setItem('cortex-tour-snapshot', JSON.stringify(snap));
    }
  }, [step, snapshot, ws.id, derived.mastery]);

  // Reserve scroll space under page content so the floating panel never hides actions.
  useEffect(() => {
    document.documentElement.classList.toggle('tour-active', step >= 0);
  }, [step]);

  const value = useMemo(() => ({ active: step >= 0, step, start, go, exit, snapshot }), [step, start, go, exit, snapshot]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <TourPanel />
    </Ctx.Provider>
  );
}

export function useTour(): TourCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useTour outside TourProvider');
  return c;
}

function TourPanel() {
  const { active, step, go, exit } = useTour();
  const { derived } = useCortex();
  const [min, setMin] = useState(false);
  const base = TOUR_STEPS[step];
  const s = base?.fallback?.when(derived.findings) ? { ...base, body: base.fallback.body, cue: base.fallback.cue } : base;
  useEffect(() => {
    document.documentElement.classList.toggle('tour-min', min);
  }, [min]);
  return (
    <AnimatePresence>
      {active && s && (
        <motion.aside
          key="tour"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          className="fixed bottom-4 right-4 z-[55] w-[360px] max-w-[calc(100vw-2rem)] card shadow-pop"
          aria-label="Guided demo"
          role="complementary"
        >
          <div className="flex items-center gap-2 px-4 h-10 border-b border-line">
            <span className="text-2xs font-semibold tracking-wider text-accent">GUIDED DEMO</span>
            <span className="num text-2xs text-faint">
              {step + 1} / {TOUR_STEPS.length}
            </span>
            <div className="flex-1 flex gap-1 mx-2">
              {TOUR_STEPS.map((_, i) => (
                <button key={i} onClick={() => go(i)} aria-label={`Go to step ${i + 1}`} className={`h-1 flex-1 rounded-full ${i <= step ? 'bg-accent' : 'bg-raised'}`} />
              ))}
            </div>
            <button onClick={() => setMin((m) => !m)} className="btn-ghost btn-sm !px-1.5" aria-label={min ? 'Expand guided demo panel' : 'Minimize guided demo panel'} aria-expanded={!min}>
              {min ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            <button onClick={exit} className="btn-ghost btn-sm !px-1.5" aria-label="Exit guided demo">
              <X size={14} />
            </button>
          </div>
          {min ? (
            <div className="flex items-center justify-between gap-2 px-4 py-2.5">
              <span className="text-xs text-muted truncate">{s.title}</span>
              {step < TOUR_STEPS.length - 1 ? (
                <button className="btn-primary btn-sm shrink-0" onClick={() => go(step + 1)}>
                  Next <ArrowRight size={13} />
                </button>
              ) : (
                <button className="btn-primary btn-sm shrink-0" onClick={exit}>
                  Finish
                </button>
              )}
            </div>
          ) : (
          <motion.div key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-4">
            <h3 className="text-sm font-semibold">{s.title}</h3>
            <p className="text-xs text-muted leading-relaxed mt-1.5">{s.body}</p>
            <p className="text-xs text-ink/90 leading-relaxed mt-2.5 pl-2.5 border-l-2 border-accent/60">{s.cue}</p>
            <div className="flex items-center justify-between mt-4">
              <button className="btn-ghost btn-sm" onClick={() => go(step - 1)} disabled={step === 0}>
                <ArrowLeft size={13} /> Back
              </button>
              {step < TOUR_STEPS.length - 1 ? (
                <button className="btn-primary btn-sm" onClick={() => go(step + 1)}>
                  Next <ArrowRight size={13} />
                </button>
              ) : (
                <button className="btn-primary btn-sm" onClick={exit}>
                  Finish
                </button>
              )}
            </div>
          </motion.div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
