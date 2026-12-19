import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Check, ChevronDown, ChevronRight, Download, FlaskConical, Menu, Moon, Plus, Search, Settings, Sun, User } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { conceptById, misconceptionById } from '../../data';
import { href, navigate, type Route } from '../../lib/router';
import { downloadText, relTime } from '../../lib/format';
import { exportWorkspace } from '../../store/persistence';
import { useCortex } from '../../store/CortexProvider';
import { Kbd } from '../ui';
import { NAV_LABEL } from './nav';

function Popover({ trigger, children, align = 'right', label }: { trigger: (open: boolean) => ReactNode; children: (close: () => void) => ReactNode; align?: 'left' | 'right'; label: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="true" aria-label={label} className="contents">
        {trigger(open)}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className={clsx('absolute top-full mt-2 z-50 card shadow-pop min-w-[240px]', align === 'right' ? 'right-0' : 'left-0')}
          >
            {children(() => setOpen(false))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Topbar({ route, onMenu, onSearch }: { route: Route; onMenu: () => void; onSearch: () => void }) {
  const { state, ws, dispatch } = useCortex();
  const unread = ws.notifications.filter((n) => !n.read).length;
  const conceptParam = route.params.get('concept');
  const mParam = route.params.get('m');
  const sub = conceptParam ? conceptById[conceptParam]?.title : mParam ? misconceptionById[mParam]?.name : undefined;

  return (
    <header className="h-14 border-b border-line bg-surface/80 backdrop-blur flex items-center gap-3 px-4 sticky top-0 z-30">
      <button className="btn-ghost btn-sm lg:hidden" onClick={onMenu} aria-label="Open navigation">
        <Menu size={16} />
      </button>

      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] min-w-0">
        <span className="text-faint truncate max-w-[140px] hidden sm:inline">{ws.name}</span>
        <ChevronRight size={13} className="text-faint hidden sm:inline shrink-0" />
        <a href={href(route.page)} className={clsx('truncate', sub ? 'text-muted hover:text-ink' : 'text-ink font-medium')}>
          {NAV_LABEL[route.page]}
        </a>
        {sub && (
          <>
            <ChevronRight size={13} className="text-faint shrink-0" />
            <span className="text-ink font-medium truncate max-w-[220px]">{sub}</span>
          </>
        )}
      </nav>

      <div className="flex-1" />

      <button onClick={onSearch} className="hidden md:flex items-center gap-2 h-8 w-64 rounded-lg border border-line bg-raised px-2.5 text-[13px] text-faint hover:text-muted hover:border-faint/40 transition" aria-label="Search and commands">
        <Search size={14} />
        <span className="flex-1 text-left">Search concepts, notes…</span>
        <Kbd>⌘K</Kbd>
      </button>
      <button onClick={onSearch} className="btn-ghost btn-sm md:hidden" aria-label="Search">
        <Search size={16} />
      </button>

      {/* Workspace selector */}
      <Popover
        label="Switch workspace"
        trigger={(open) => (
          <span className={clsx('hidden sm:flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-[13px] cursor-pointer transition', open ? 'border-accent/50 bg-raised' : 'border-line hover:bg-raised')}>
            <span className={clsx('w-1.5 h-1.5 rounded-full', ws.kind === 'demo' ? 'bg-amber' : 'bg-teal')} />
            <span className="max-w-[120px] truncate">{ws.kind === 'demo' ? 'Demo' : ws.name}</span>
            <ChevronDown size={13} className="text-faint" />
          </span>
        )}
      >
        {(close) => (
          <div className="p-1.5 w-72">
            <div className="label px-2 pt-1 pb-2">Workspaces</div>
            {Object.values(state.workspaces).map((w) => (
              <button
                key={w.id}
                onClick={() => {
                  dispatch({ type: 'SWITCH_WORKSPACE', id: w.id });
                  close();
                }}
                className="w-full flex items-center gap-2 px-2 h-9 rounded-md text-[13px] hover:bg-raised text-left"
              >
                <span className={clsx('w-1.5 h-1.5 rounded-full', w.kind === 'demo' ? 'bg-amber' : 'bg-teal')} />
                <span className="flex-1 truncate">{w.name}</span>
                {w.id === ws.id && <Check size={14} className="text-accent" />}
              </button>
            ))}
            <div className="border-t border-line my-1.5" />
            {!state.workspaces.demo && (
              <button
                onClick={() => {
                  dispatch({ type: 'LOAD_DEMO' });
                  close();
                }}
                className="w-full flex items-center gap-2 px-2 h-9 rounded-md text-[13px] hover:bg-raised text-muted"
              >
                <FlaskConical size={14} /> Load fictional demo workspace
              </button>
            )}
            <button
              onClick={() => {
                const name = prompt('Name for the new workspace', 'My workspace');
                if (name) dispatch({ type: 'CREATE_WORKSPACE', name });
                close();
              }}
              className="w-full flex items-center gap-2 px-2 h-9 rounded-md text-[13px] hover:bg-raised text-muted"
            >
              <Plus size={14} /> New workspace
            </button>
          </div>
        )}
      </Popover>

      {/* Notifications */}
      <Popover
        label={`Notifications, ${unread} unread`}
        trigger={() => (
          <span className="relative btn-ghost btn-sm !h-8 !w-8 !px-0 cursor-pointer">
            <Bell size={16} />
            {unread > 0 && <span className="absolute top-1 right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-rose text-[9px] font-bold text-white grid place-items-center num">{unread}</span>}
          </span>
        )}
      >
        {(close) => (
          <div className="w-80">
            <div className="flex items-center justify-between px-3 h-10 border-b border-line">
              <span className="text-[13px] font-medium">Notifications</span>
              <button className="text-2xs text-accent hover:underline disabled:opacity-40" disabled={!unread} onClick={() => dispatch({ type: 'MARK_ALL_READ' })}>
                Mark all read
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto">
              {ws.notifications.length === 0 && <p className="text-xs text-muted p-4 text-center">Nothing yet. Notifications appear when CORTEX notices a pattern or a concept is mastered.</p>}
              {ws.notifications.slice(0, 20).map((n) => (
                <button
                  key={n.id}
                  onClick={() => {
                    if (n.link) window.location.hash = n.link.replace(/^#/, '');
                    dispatch({ type: 'MARK_ALL_READ' });
                    close();
                  }}
                  className="w-full text-left px-3 py-2.5 border-b border-line last:border-0 hover:bg-raised flex gap-2.5"
                >
                  <span className={clsx('mt-1.5 w-1.5 h-1.5 rounded-full shrink-0', n.read ? 'bg-transparent' : 'bg-accent')} />
                  <span className="min-w-0">
                    <span className="block text-[13px] text-ink">{n.title}</span>
                    <span className="block text-xs text-muted mt-0.5 leading-snug">{n.body}</span>
                    <span className="block text-2xs text-faint mt-1">{relTime(n.ts)}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </Popover>

      <button
        className="btn-ghost btn-sm !h-8 !w-8 !px-0"
        onClick={() => dispatch({ type: 'SET_THEME', theme: state.ui.theme === 'dark' ? 'light' : 'dark' })}
        aria-label={`Switch to ${state.ui.theme === 'dark' ? 'light' : 'dark'} theme`}
        title="Toggle theme"
      >
        {state.ui.theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
      </button>

      {/* Profile */}
      <Popover
        label="Profile menu"
        trigger={() => (
          <span className="w-8 h-8 rounded-full bg-gradient-to-br from-accent/80 to-teal/80 text-white text-xs font-semibold grid place-items-center cursor-pointer">
            {ws.profile.displayName
              .split(' ')
              .map((p) => p[0])
              .join('')
              .slice(0, 2)
              .toUpperCase() || <User size={14} />}
          </span>
        )}
      >
        {(close) => (
          <div className="p-1.5 w-60">
            <div className="px-2 py-2">
              <div className="text-[13px] font-medium">{ws.profile.displayName}</div>
              <div className="text-xs text-muted">
                Grade {ws.profile.gradeLevel} · {ws.profile.minutesPerDay} min/day
              </div>
              {ws.kind === 'demo' && <div className="text-2xs text-amber mt-1">Fictional demonstration student</div>}
            </div>
            <div className="border-t border-line my-1" />
            <button
              onClick={() => {
                navigate('settings');
                close();
              }}
              className="w-full flex items-center gap-2 px-2 h-8 rounded-md text-[13px] hover:bg-raised text-muted"
            >
              <Settings size={14} /> Settings & profile
            </button>
            <button
              onClick={() => {
                downloadText(`cortex-${ws.name.replace(/\W+/g, '-').toLowerCase()}.json`, exportWorkspace(ws));
                close();
              }}
              className="w-full flex items-center gap-2 px-2 h-8 rounded-md text-[13px] hover:bg-raised text-muted"
            >
              <Download size={14} /> Export my data
            </button>
          </div>
        )}
      </Popover>
    </header>
  );
}
