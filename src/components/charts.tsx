import { Table2, LineChart as LineIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useCortex } from '../store/CortexProvider';
import { Card } from './ui';

/**
 * Chart palette. Categorical slots validated (lightness band, chroma, CVD
 * separation, contrast) against each theme's surface — see TECHNICAL_ARCHITECTURE.md.
 * Slot order is fixed: geometry, algebra, history. Status colors are separate.
 */
const PALETTE = {
  light: { s1: '#2e5ee6', s2: '#0d9480', s3: '#8b5cf6', grid: '#e6e9ef', axis: '#8c94a5', text: '#565f72', surface: '#ffffff', good: '#0d9480', warn: '#bf780a', bad: '#d63a4a', neutral: '#8c94a5' },
  dark: { s1: '#608cff', s2: '#0fa595', s3: '#9b7bf0', grid: '#232833', axis: '#687082', text: '#969eb0', surface: '#13161d', good: '#2dd4bf', warn: '#f5b74f', bad: '#f87171', neutral: '#687082' },
};

export function useChartTheme() {
  const { state } = useCortex();
  return PALETTE[state.ui.theme];
}

export const SUBJECT_SLOT = { geometry: 's1', algebra: 's2', history: 's3' } as const;

export function axisProps(t: ReturnType<typeof useChartTheme>) {
  return { stroke: t.axis, tick: { fill: t.text, fontSize: 11 }, tickLine: false, axisLine: { stroke: t.grid } } as const;
}

interface TooltipRow {
  name?: string | number;
  value?: number | string | null;
  color?: string;
  dataKey?: string | number;
}

/** Shared tooltip: text in text inks; a colored swatch carries identity. */
export function ChartTooltip({ active, payload, label, format = (v: number) => String(v) }: { active?: boolean; payload?: TooltipRow[]; label?: ReactNode; format?: (v: number, key?: string) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-surface shadow-pop px-3 py-2 text-xs min-w-[140px]">
      {label !== undefined && <div className="text-muted mb-1">{label}</div>}
      {payload
        .filter((p) => p.value !== null && p.value !== undefined)
        .map((p) => (
          <div key={String(p.dataKey)} className="flex items-center gap-2 py-0.5">
            <span className="w-2 h-2 rounded-sm" style={{ background: p.color }} />
            <span className="text-muted flex-1">{p.name}</span>
            <span className="num text-ink font-medium">{typeof p.value === 'number' ? format(p.value, String(p.dataKey)) : p.value}</span>
          </div>
        ))}
    </div>
  );
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1">
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1.5 text-2xs text-muted">
          <span className="w-2.5 h-2.5 rounded-sm" style={{ background: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  );
}

/** Card with a title, optional legend, and a chart ⇄ table toggle for accessibility. */
export function ChartCard({
  title,
  description,
  legend,
  children,
  table,
  className,
  empty,
}: {
  title: string;
  description?: string;
  legend?: { label: string; color: string }[];
  children: ReactNode;
  table: { columns: string[]; rows: (string | number)[][] };
  className?: string;
  empty?: string | false;
}) {
  const [asTable, setAsTable] = useState(false);
  return (
    <Card className={`p-5 ${className ?? ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{title}</h3>
          {description && <p className="text-xs text-muted mt-0.5 leading-relaxed">{description}</p>}
        </div>
        {!empty && (
          <button className="btn-ghost btn-sm !px-2 shrink-0" onClick={() => setAsTable((v) => !v)} aria-label={asTable ? 'Show chart' : 'Show as table'} title={asTable ? 'Show chart' : 'Show as table'}>
            {asTable ? <LineIcon size={14} /> : <Table2 size={14} />}
          </button>
        )}
      </div>
      {legend && !asTable && !empty && <div className="mt-3">{<Legend items={legend} />}</div>}
      <div className="mt-3">
        {empty ? (
          <div className="h-[200px] grid place-items-center text-xs text-faint text-center px-6">{empty}</div>
        ) : asTable ? (
          <div className="max-h-[260px] overflow-auto rounded-lg border border-line">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-raised">
                <tr>
                  {table.columns.map((c) => (
                    <th key={c} className="text-left font-medium text-muted px-3 py-2">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((r, i) => (
                  <tr key={i} className="border-t border-line">
                    {r.map((v, j) => (
                      <td key={j} className="px-3 py-1.5 num">
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          children
        )}
      </div>
    </Card>
  );
}
