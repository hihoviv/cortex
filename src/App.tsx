import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { CommandPalette } from './components/shell/CommandPalette';
import { NAV } from './components/shell/nav';
import { Sidebar } from './components/shell/Sidebar';
import { Topbar } from './components/shell/Topbar';
import { navigate, useRoute, type RouteId } from './lib/router';
import { useCortex } from './store/CortexProvider';
import { TourProvider } from './tour/TourProvider';
import { Onboarding } from './pages/Onboarding';
import { Overview } from './pages/Overview';
import { KnowledgeMap } from './pages/KnowledgeMap';
import { Diagnostics } from './pages/Diagnostics';
import { LearningPathPage } from './pages/LearningPath';
import { StudyStudio } from './pages/StudyStudio';
import { PracticeArena } from './pages/PracticeArena';
import { MisconceptionLab } from './pages/MisconceptionLab';
import { Analytics } from './pages/Analytics';
import { Library } from './pages/Library';
import { SettingsPage } from './pages/Settings';
import { Logo } from './components/shell/Logo';

const PAGES: Record<RouteId, () => JSX.Element> = {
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
                <Page />
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </TourProvider>
  );
}
