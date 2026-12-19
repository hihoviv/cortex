import { useCallback, useRef, type ReactNode } from 'react';

export interface Pt {
  x: number;
  y: number;
}

/** Coordinate plane mapping math coordinates (y up) to SVG pixels. */
export function usePlane(size: number, range: number) {
  const scale = size / (2 * range);
  const toPx = (p: Pt) => ({ x: size / 2 + p.x * scale, y: size / 2 - p.y * scale });
  const fromPx = (x: number, y: number) => ({ x: (x - size / 2) / scale, y: (size / 2 - y) / scale });
  return { scale, toPx, fromPx, size, range };
}

/** Pointer + keyboard dragging inside an SVG with a viewBox. */
export function useSvgDrag(svgRef: React.RefObject<SVGSVGElement | null>, onMove: (key: string, svgX: number, svgY: number) => void) {
  const active = useRef<string | null>(null);
  const toSvg = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return null;
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const m = svg.getScreenCTM();
      if (!m) return null;
      const r = pt.matrixTransform(m.inverse());
      return { x: r.x, y: r.y };
    },
    [svgRef],
  );
  const start = (key: string) => (e: React.PointerEvent) => {
    e.preventDefault();
    active.current = key;
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    if (!active.current) return;
    const p = toSvg(e.clientX, e.clientY);
    if (p) onMove(active.current, p.x, p.y);
  };
  const end = () => (active.current = null);
  return { start, svgProps: { onPointerMove: move, onPointerUp: end, onPointerLeave: end, style: { touchAction: 'none' as const } } };
}

export function Handle({ x, y, label, color = 'rgb(var(--accent))', onPointerDown, onKey, name }: { x: number; y: number; label?: string; color?: string; onPointerDown: (e: React.PointerEvent) => void; onKey?: (dx: number, dy: number) => void; name: string }) {
  return (
    <g
      tabIndex={0}
      role="slider"
      aria-label={`${name}. Use arrow keys to move.`}
      aria-valuetext={label}
      onPointerDown={onPointerDown}
      onKeyDown={(e) => {
        const d: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
        if (d[e.key] && onKey) {
          e.preventDefault();
          onKey(...d[e.key]);
        }
      }}
      className="cursor-grab active:cursor-grabbing outline-none [&:focus-visible>circle:first-child]:stroke-[3]"
    >
      <circle cx={x} cy={y} r={14} fill="transparent" stroke={color} strokeOpacity={0} />
      <circle cx={x} cy={y} r={6.5} fill={color} stroke="rgb(var(--surface))" strokeWidth={2} />
      {label && (
        <text x={x + 10} y={y - 10} fontSize={11} fill="rgb(var(--ink))" fontWeight={600} style={{ pointerEvents: 'none' }}>
          {label}
        </text>
      )}
    </g>
  );
}

export function Grid({ size, range, step = 1, labels = true }: { size: number; range: number; step?: number; labels?: boolean }) {
  const s = size / (2 * range);
  const lines: ReactNode[] = [];
  for (let i = -range; i <= range; i += step) {
    const p = size / 2 + i * s;
    const axis = i === 0;
    lines.push(<line key={`v${i}`} x1={p} y1={0} x2={p} y2={size} stroke={axis ? 'rgb(var(--faint))' : 'rgb(var(--line))'} strokeWidth={axis ? 1.25 : 0.6} />);
    lines.push(<line key={`h${i}`} x1={0} y1={p} x2={size} y2={p} stroke={axis ? 'rgb(var(--faint))' : 'rgb(var(--line))'} strokeWidth={axis ? 1.25 : 0.6} />);
    if (labels && i !== 0 && i % (range > 6 ? 2 : 1) === 0) {
      lines.push(
        <text key={`lx${i}`} x={p} y={size / 2 + 12} fontSize={9} textAnchor="middle" fill="rgb(var(--faint))">
          {i}
        </text>,
        <text key={`ly${i}`} x={size / 2 - 5} y={size / 2 - i * s + 3} fontSize={9} textAnchor="end" fill="rgb(var(--faint))">
          {i}
        </text>,
      );
    }
  }
  return <g aria-hidden>{lines}</g>;
}

export function Readout({ items }: { items: { label: string; value: ReactNode; tone?: 'accent' | 'teal' | 'rose' | 'amber' }[] }) {
  const tones = { accent: 'text-accent', teal: 'text-teal', rose: 'text-rose', amber: 'text-amber' };
  return (
    <dl className="grid grid-cols-2 gap-2">
      {items.map((i) => (
        <div key={i.label} className="rounded-lg bg-raised/60 border border-line px-3 py-2">
          <dt className="text-2xs text-faint">{i.label}</dt>
          <dd className={`num text-sm font-semibold mt-0.5 ${i.tone ? tones[i.tone] : 'text-ink'}`}>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Slider({ label, value, min, max, step = 1, onChange, format }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; format?: (v: number) => string }) {
  return (
    <label className="block">
      <span className="flex justify-between text-xs text-muted mb-1">
        <span>{label}</span>
        <span className="num text-ink">{format ? format(value) : value}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[rgb(var(--accent))]" aria-label={label} />
    </label>
  );
}

export const round = (v: number, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
export const fmt = (v: number, d = 2) => {
  const r = round(v, d);
  return Object.is(r, -0) ? '0' : String(r).replace('-', '−');
};
export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Interior angle at vertex b (degrees). */
export function angleAt(a: Pt, b: Pt, c: Pt) {
  const v1 = { x: a.x - b.x, y: a.y - b.y };
  const v2 = { x: c.x - b.x, y: c.y - b.y };
  const cos = (v1.x * v2.x + v1.y * v2.y) / (Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y));
  return (Math.acos(clamp(cos, -1, 1)) * 180) / Math.PI;
}

/** SVG arc path for the angle region from a1 to a2 degrees (math convention, y up) around (cx, cy) in SVG coords. */
export function arcPath(cx: number, cy: number, r: number, a1: number, a2: number) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const p1 = { x: cx + r * Math.cos(rad(a1)), y: cy - r * Math.sin(rad(a1)) };
  const p2 = { x: cx + r * Math.cos(rad(a2)), y: cy - r * Math.sin(rad(a2)) };
  const large = (((a2 - a1) % 360) + 360) % 360 > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${p1.x} ${p1.y} A ${r} ${r} 0 ${large} 0 ${p2.x} ${p2.y} Z`;
}

export function VizFrame({ children, controls, caption }: { children: ReactNode; controls: ReactNode; caption?: ReactNode }) {
  return (
    <div className="grid md:grid-cols-[minmax(0,1fr)_260px] gap-4">
      <div className="rounded-xl border border-line bg-bg/60 p-2 flex items-center justify-center min-h-[280px]">{children}</div>
      <div className="space-y-4">
        {controls}
        {caption && <div className="text-xs text-muted leading-relaxed border-l-2 border-accent/50 pl-3">{caption}</div>}
      </div>
    </div>
  );
}
