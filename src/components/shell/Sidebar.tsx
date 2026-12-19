import clsx from 'clsx';
import { PanelLeftClose, PanelLeftOpen, PlayCircle } from 'lucide-react';
import { useCortex } from '../../store/CortexProvider';
import { href, type RouteId } from '../../lib/router';
import { NAV } from './nav';
import { Logo } from './Logo';
import { useTour } from '../../tour/TourProvider';

const GROUPS: { id: 'learn' | 'insight' | 'system'; label: string }[] = [
  { id: 'learn', label: 'Learn' },
  { id: 'insight', label: 'Insight' },
  { id: 'system', label: 'Workspace' },
];

export function Sidebar({ page, mobileOpen, onNavigate }: { page: RouteId; mobileOpen: boolean; onNavigate: () => void }) {
  const { state, dispatch, derived } = useCortex();
  const tour = useTour();
  const collapsed = state.ui.sidebarCollapsed && !mobileOpen;
  const recurring = derived.findings.filter((f) => f.status === 'recurring').length;

  return (
    <aside
      className={clsx(
        'flex flex-col border-r border-line bg-surface h-full transition-[width] duration-200 z-40',
        collapsed ? 'w-[60px]' : 'w-[232px]',
        'max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:shadow-pop',
        !mobileOpen && 'max-lg:-translate-x-full',
        'max-lg:transition-transform',
      )}
      aria-label="Main navigation"
    >
      <div className={clsx('flex items-center h-14 border-b border-line', collapsed ? 'justify-center' : 'px-4 gap-2.5')}>
        <Logo size={24} />
        {!collapsed && (
          <div className="leading-none">
            <div className="text-[13px] font-semibold tracking-[0.18em]">CORTEX</div>
            <div className="text-[10px] text-faint mt-1">Adaptive learning intelligence</div>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-3">
        {GROUPS.map((g) => (
          <div key={g.id} className="mb-3">
            {!collapsed && <div className="label px-4 mb-1.5">{g.label}</div>}
            <ul className="space-y-0.5 px-2">
              {NAV.filter((n) => n.group === g.id).map((n) => {
                const active = page === n.id;
                const Icon = n.icon;
                return (
                  <li key={n.id}>
                    <a
                      href={href(n.id)}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      title={collapsed ? n.label : undefined}
                      className={clsx(
                        'group relative flex items-center gap-2.5 h-8 rounded-md text-[13px] transition-colors',
                        collapsed ? 'justify-center' : 'px-2.5',
                        active ? 'bg-raised text-ink font-medium' : 'text-muted hover:text-ink hover:bg-raised/60',
                      )}
                    >
                      {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-accent" />}
                      <Icon size={16} strokeWidth={1.75} className={active ? 'text-accent' : ''} />
                      {!collapsed && <span className="flex-1 truncate">{n.label}</span>}
                      {!collapsed && n.id === 'lab' && recurring > 0 && (
                        <span className="num text-[10px] font-semibold rounded px-1.5 h-4 grid place-items-center bg-rose/15 text-rose">{recurring}</span>
                      )}
                      {collapsed && n.id === 'lab' && recurring > 0 && <span className="absolute top-1 right-2 w-1.5 h-1.5 rounded-full bg-rose" />}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-line p-2 space-y-1">
        <button
          onClick={() => {
            tour.start();
            onNavigate();
          }}
          className={clsx('w-full flex items-center gap-2.5 h-8 rounded-md text-[13px] text-muted hover:text-ink hover:bg-raised/60', collapsed ? 'justify-center' : 'px-2.5')}
          title="Guided demo"
        >
          <PlayCircle size={16} strokeWidth={1.75} />
          {!collapsed && 'Guided demo'}
        </button>
        <button
          onClick={() => dispatch({ type: 'TOGGLE_SIDEBAR' })}
          className={clsx('w-full hidden lg:flex items-center gap-2.5 h-8 rounded-md text-[13px] text-muted hover:text-ink hover:bg-raised/60', collapsed ? 'justify-center' : 'px-2.5')}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen size={16} strokeWidth={1.75} /> : <PanelLeftClose size={16} strokeWidth={1.75} />}
          {!collapsed && 'Collapse'}
        </button>
      </div>
    </aside>
  );
}
