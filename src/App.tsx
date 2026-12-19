import { AnimatePresence, motion } from 'framer-motion';
import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from 'react';
import { CommandPalette } from './components/shell/CommandPalette';
import { NAV } from './components/shell/nav';
import { Sidebar } from './components/shell/Sidebar';
import { Topbar } from './components/shell/Topbar';
import { navigate, useRoute, type RouteId } from './lib/router';
import { useCortex } from './store/CortexProvider';
import { TourProvider } from './tour/TourProvider';
import { Onboarding } from './pages/Onboarding';
import { Overview } from './pages/Overview';

// Pages other than Overview load on demand so the first screen downloads less.
const KnowledgeMap = lazy(() => import('./pages/KnowledgeMap').then((m) => ({ default: m.KnowledgeMap })));
const Diagnostics = lazy(() => import('./pages/Diagnostics').then((m) => ({ default: m.Diagnostics })));
const LearningPathPage = lazy(() => import('./pages/LearningPath').then((m) => ({ default: m.LearningPathPage })));
const StudyStudio = lazy(() => import('./pages/StudyStudio').then((m) => ({ default: m.StudyStudio })));
const PracticeArena = lazy(() => import('./pages/PracticeArena').then((m) => ({ default: m.PracticeArena })));
const MisconceptionLab = lazy(() => import('./pages/MisconceptionLab').then((m) => ({ default: m.MisconceptionLab })));
const Analytics = lazy(() => import('./pages/Analytics').then((m) => ({ default: m.Analytics })));
const Library = lazy(() => import('./pages/Library').then((m) => ({ default: m.Library })));
const SettingsPage = lazy(() => import('./pages/Settings').then((m) => ({ default: m.SettingsPage })));
import { Logo } from './components/shell/Logo';
import { ErrorBoundary, clearChunkReloadGuard } from './components/ErrorBoundary';

const PAGES: Record<RouteId, ComponentType> = {
  overview: Overview,
  map: KnowledgeMap,
  diagnostics: Diagnostics,
  path: LearningPathPage,
  studio: StudyStudio,
  practice: PracticeArena,
  lab: MisconceptionLab,
  analytics: Analytics,
  library: Library,
  settings: SettingsPage,
};

const isTyping = (e: KeyboardEvent) => {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
};

export function App() {
  const { ws, ready, state } = useCortex();
  const route = useRoute();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const gPressed = useRef(0);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }
      if (isTyping(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '/') {
        e.preventDefault();
        setPaletteOpen(true);
      } else if (e.key === 'g') {
        gPressed.current = Date.now();
      } else if (Date.now() - gPressed.current < 1200) {
        const item = NAV.find((n) => n.shortcut === e.key);
        if (item) navigate(item.id);
        gPressed.current = 0;
      }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  // A page loaded fine, so a later stale-file error may reload again.
  useEffect(() => {
    if (ready) {
      const t = setTimeout(clearChunkReloadGuard, 3000);
      return () => clearTimeout(t);
    }
  }, [ready, route.page]);

  // Scroll to top and move focus on page change (keyboard/screen reader friendly).
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
    setMobileNav(false);
  }, [route.page]);

  if (!ready) {
    return (
      <div className="h-full grid place-items-center">
        <div className="flex items-center gap-3 text-muted text-sm">
          <Logo size={28} /> Loading your workspace…
        </div>
      </div>
    );
  }

  if (!ws.onboarded) return <Onboarding />;

  const Page = PAGES[route.page];
  return (
    <TourProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] btn-primary">
        Skip to content
      </a>
      <div className="h-full flex">
        <Sidebar page={route.page} mobileOpen={mobileNav} onNavigate={() => setMobileNav(false)} />
        {mobileNav && <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={() => setMobileNav(false)} />}
        <div className="flex-1 min-w-0 flex flex-col h-full">
          <Topbar route={route} onMenu={() => setMobileNav(true)} onSearch={() => setPaletteOpen(true)} />
          {ws.kind === 'demo' && (
            <div className="bg-amber/10 border-b border-amber/25 text-amber text-xs px-4 py-1.5 flex items-center gap-2">
              <span className="font-semibold">Demonstration workspace.</span>
              <span className="text-amber/80">Maya Chen is a fictional student; all activity shown is scripted example data.</span>
            </div>
          )}
          <main id="main" ref={mainRef} className={`flex-1 overflow-y-auto ${route.page === 'map' || route.page === 'studio' ? '' : 'page-scroll'}`} tabIndex={-1}>
            <AnimatePresence mode="wait">
              <motion.div
                key={route.page + ws.id}
                initial={state.ui.reducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="h-full"
              >
                <ErrorBoundary resetKey={route.page}>
                  <Suspense fallback={<div className="p-8 text-sm text-muted">Loading…</div>}>
                    <Page />
                  </Suspense>
                </ErrorBoundary>
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </TourProvider>
  );
}
