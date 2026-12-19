import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, CornerDownLeft, FileText, FlaskConical, Moon, Network, PlayCircle, Search, Stethoscope, Target, type LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { concepts, misconceptions, subjectById } from '../../data';
import { navigate } from '../../lib/router';
import { useCortex } from '../../store/CortexProvider';
import { useTour } from '../../tour/TourProvider';
import { Kbd, StatusDot } from '../ui';
import { NAV } from './nav';

interface Item {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: LucideIcon | null;
  keywords?: string;
  run: () => void;
  dot?: React.ReactNode;
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, ws, dispatch, derived } = useCortex();
  const tour = useTour();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setQ('');
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const out: Item[] = [];
    out.push(
      { id: 'a-diag', group: 'Actions', label: 'Start a diagnostic', icon: Stethoscope, run: () => navigate('diagnostics') },
      { id: 'a-practice', group: 'Actions', label: 'Practice weakest concept', icon: Target, run: () => navigate('practice', { mode: 'targeted' }) },
      { id: 'a-theme', group: 'Actions', label: `Switch to ${state.ui.theme === 'dark' ? 'light' : 'dark'} theme`, icon: Moon, run: () => dispatch({ type: 'SET_THEME', theme: state.ui.theme === 'dark' ? 'light' : 'dark' }) },
      { id: 'a-tour', group: 'Actions', label: 'Start the guided demo', hint: '≈2 min', icon: PlayCircle, run: () => tour.start() },
    );
    for (const n of NAV) out.push({ id: `p-${n.id}`, group: 'Go to', label: n.label, icon: n.icon, hint: n.shortcut ? `G ${n.shortcut}` : undefined, run: () => navigate(n.id) });
    for (const c of concepts) {
      const m = derived.mastery[c.id];
      out.push({
        id: `c-${c.id}`,
        group: 'Concepts',
        label: c.title,
        hint: subjectById[c.subject].title,
        icon: null,
        dot: m ? <StatusDot status={m.status} /> : null,
        keywords: `${c.summary} ${c.keyIdeas.join(' ')}`,
        run: () => navigate('map', { concept: c.id }),
      });
      out.push({ id: `l-${c.id}`, group: 'Lessons', label: `Study: ${c.title}`, icon: BookOpen, keywords: c.summary, run: () => navigate('studio', { concept: c.id }) });
    }
    for (const m of misconceptions) out.push({ id: `m-${m.id}`, group: 'Misconceptions', label: m.name, icon: FlaskConical, keywords: m.description, run: () => navigate('lab', { m: m.id }) });
    for (const n of ws.notes) out.push({ id: `n-${n.id}`, group: 'Notes', label: n.title, icon: FileText, keywords: n.body, run: () => navigate('studio', { tab: 'notes', note: n.id, concept: n.conceptId }) });
    return out;
  }, [state.ui.theme, ws.notes, derived.mastery, dispatch, tour]);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return items.filter((i) => i.group === 'Actions' || i.group === 'Go to');
    const terms = t.split(/\s+/);
    return items
      .map((i) => {
        const hay = `${i.label} ${i.hint ?? ''} ${i.keywords ?? ''}`.toLowerCase();
        if (!terms.every((x) => hay.includes(x))) return null;
        const score = i.label.toLowerCase().startsWith(t) ? 3 : i.label.toLowerCase().includes(t) ? 2 : 1;
        return { i, score };
      })
      .filter((x): x is { i: Item; score: number } => !!x)
      .sort((a, b) => b.score - a.score)
      .slice(0, 40)
      .map((x) => x.i);
  }, [q, items]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const run = (i: Item | undefined) => {
    if (!i) return;
    onClose();
    i.run();
  };

  let lastGroup = '';
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[12vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            className="relative w-full max-w-xl card shadow-pop overflow-hidden"
            initial={{ y: -8, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: -8, scale: 0.98 }}
            transition={{ duration: 0.14 }}
          >
            <div className="flex items-center gap-2.5 px-4 h-12 border-b border-line">
              <Search size={16} className="text-faint" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setActive((a) => Math.min(filtered.length - 1, a + 1));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActive((a) => Math.max(0, a - 1));
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    run(filtered[active]);
                  } else if (e.key === 'Escape') onClose();
                }}
                placeholder="Search concepts, misconceptions, notes, or type a command…"
                className="flex-1 bg-transparent outline-none text-sm placeholder:text-faint"
                aria-label="Search"
                role="combobox"
                aria-expanded="true"
                aria-controls="cmdk-list"
                aria-activedescendant={filtered[active] ? `cmdk-${filtered[active].id}` : undefined}
              />
              <Kbd>Esc</Kbd>
            </div>
            <div ref={listRef} id="cmdk-list" role="listbox" className="max-h-[52vh] overflow-y-auto p-1.5">
              {filtered.length === 0 && <p className="text-sm text-muted text-center py-8">No results for “{q}”.</p>}
              {filtered.map((i, idx) => {
                const header = i.group !== lastGroup ? i.group : null;
                lastGroup = i.group;
                const Icon = i.icon;
                return (
                  <div key={i.id}>
                    {header && <div className="label px-2.5 pt-2.5 pb-1">{header}</div>}
                    <button
                      id={`cmdk-${i.id}`}
                      data-idx={idx}
                      role="option"
                      aria-selected={idx === active}
                      onMouseMove={() => setActive(idx)}
                      onClick={() => run(i)}
                      className={clsx('w-full flex items-center gap-2.5 px-2.5 h-9 rounded-md text-[13px] text-left', idx === active ? 'bg-raised text-ink' : 'text-muted')}
                    >
                      <span className="w-4 grid place-items-center">{Icon ? <Icon size={15} strokeWidth={1.75} /> : i.dot ?? <Network size={15} />}</span>
                      <span className="flex-1 truncate">{i.label}</span>
                      {i.hint && <span className="text-2xs text-faint">{i.hint}</span>}
                      {idx === active && <CornerDownLeft size={13} className="text-faint" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
