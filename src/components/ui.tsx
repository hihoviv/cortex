import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import clsx from 'clsx';
import type { MasteryStatus, MisconceptionStatus } from '../types';
import { STATUS_LABEL } from '../engine/mastery';
import { FINDING_LABEL } from '../engine/misconceptions';
import { FINDING_COLOR, statusRgb } from '../lib/status';

export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={clsx('card', className)} {...rest}>
      {children}
    </div>
  );
}

export function SectionTitle({ title, hint, action, icon }: { title: string; hint?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 mb-4">
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
          {icon}
          {title}
        </h2>
        {hint && <p className="text-xs text-muted mt-0.5">{hint}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div className="min-w-0 max-w-2xl">
        <h1 className="text-xl font-semibold tracking-tight text-ink">{title}</h1>
        {description && <p className="text-sm text-muted mt-1 leading-relaxed">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatusDot({ status, size = 8 }: { status: MasteryStatus; size?: number }) {
  return <span aria-hidden className="inline-block rounded-full shrink-0" style={{ width: size, height: size, background: statusRgb(status) }} />;
}

export function StatusBadge({ status, className }: { status: MasteryStatus; className?: string }) {
  return (
    <span
      className={clsx('inline-flex items-center gap-1.5 rounded-md px-1.5 h-5 text-2xs font-medium whitespace-nowrap', className)}
      style={{ background: statusRgb(status, 0.12), color: statusRgb(status) }}
    >
      <StatusDot status={status} size={6} />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function FindingBadge({ status }: { status: MisconceptionStatus }) {
  const c = FINDING_COLOR[status];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md px-1.5 h-5 text-2xs font-medium whitespace-nowrap" style={{ background: `rgb(${c} / 0.12)`, color: `rgb(${c})` }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: `rgb(${c})` }} />
      {FINDING_LABEL[status]}
    </span>
  );
}

export function MasteryBar({ value, lower, status, className, showLabel }: { value: number; lower?: number; status?: MasteryStatus; className?: string; showLabel?: boolean }) {
  const color = status ? statusRgb(status) : 'rgb(var(--accent))';
  return (
    <div className={clsx('flex items-center gap-2', className)}>
      <div className="relative h-1.5 flex-1 rounded-full bg-raised overflow-hidden" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)} aria-label="Mastery estimate">
        {lower !== undefined && <div className="absolute inset-y-0 left-0 rounded-full opacity-25" style={{ width: `${Math.min(100, value * 100)}%`, background: color }} />}
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          initial={false}
          animate={{ width: `${Math.min(100, (lower ?? value) * 100)}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          style={{ background: color }}
        />
      </div>
      {showLabel && <span className="num text-xs text-muted w-9 text-right">{Math.round(value * 100)}%</span>}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-6">
      {icon && <div className="w-10 h-10 rounded-xl bg-raised border border-line grid place-items-center text-muted mb-3">{icon}</div>}
      <p className="text-sm font-medium text-ink">{title}</p>
      {body && <p className="text-xs text-muted mt-1 max-w-sm leading-relaxed">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange, className }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div role="tablist" className={clsx('inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-raised border border-line', className)}>
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={clsx('h-7 px-3 rounded-md text-xs font-medium transition-colors', value === t.id ? 'bg-surface text-ink shadow-sm border border-line' : 'text-muted hover:text-ink border border-transparent')}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', on);
    setTimeout(() => ref.current?.querySelector<HTMLElement>('input,textarea,button,select')?.focus(), 30);
    return () => {
      window.removeEventListener('keydown', on);
      prev?.focus?.();
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[10vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={clsx('relative w-full card shadow-pop max-h-[80vh] overflow-auto', wide ? 'max-w-3xl' : 'max-w-lg')}
            initial={{ y: 12, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 8, scale: 0.98 }}
            transition={{ duration: 0.16 }}
          >
            <div className="flex items-center justify-between px-5 h-12 border-b border-line sticky top-0 bg-surface z-10">
              <h2 className="text-sm font-semibold">{title}</h2>
              <button className="btn-ghost btn-sm" onClick={onClose} aria-label="Close">
                <X size={14} />
              </button>
            </div>
            <div className="p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="inline-flex items-center h-5 px-1.5 rounded border border-line bg-raised text-2xs font-mono text-muted">{children}</kbd>;
}

export function Stat({ label, value, sub, accent }: { label: string; value: ReactNode; sub?: ReactNode; accent?: string }) {
  return (
    <div className="min-w-0">
      <div className="label">{label}</div>
      <div className="num text-2xl font-semibold tracking-tight mt-1" style={accent ? { color: accent } : undefined}>
        {value}
      </div>
      {sub && <div className="text-xs text-muted mt-0.5 truncate">{sub}</div>}
    </div>
  );
}

export function DemoLabel() {
  return <span className="chip !h-5 !text-[10px] !border-amber/40 !text-amber !bg-amber/10">Fictional demo data</span>;
}
