import clsx from 'clsx';
import { useRef, useState } from 'react';
import { clamp, fmt, Grid, Handle, Readout, Slider, usePlane, useSvgDrag, VizFrame, type Pt } from './common';

const SIZE = 360;

function useGridDrag(range: number, snap: number, setter: (key: string, p: Pt) => void) {
  const svgRef = useRef<SVGSVGElement>(null);
  const plane = usePlane(SIZE, range);
  const { start, svgProps } = useSvgDrag(svgRef, (key, x, y) => {
    const m = plane.fromPx(x, y);
    setter(key, { x: clamp(Math.round(m.x / snap) * snap, -range, range), y: clamp(Math.round(m.y / snap) * snap, -range, range) });
  });
  return { svgRef, plane, start, svgProps };
}

const frac = (num: number, den: number) => {
  if (den === 0) return 'undefined';
  const g = (a: number, b: number): number => (b ? g(b, a % b) : Math.abs(a));
  const n = Math.round(num * 2);
  const d = Math.round(den * 2);
  const k = g(n, d) || 1;
  const sn = (n / k) * Math.sign(d);
  const sd = Math.abs(d / k);
  return sd === 1 ? fmt(sn) : `${fmt(sn)}/${sd}`;
};

export function lineEquation(m: number, b: number): string {
  const r = (v: number) => Math.round(v * 100) / 100;
  m = r(m);
  b = r(b);
  if (m === 0) return `y = ${fmt(b)}`;
  const mp = m === 1 ? 'x' : m === -1 ? '−x' : `${fmt(m)}x`;
  return b === 0 ? `y = ${mp}` : `y = ${mp} ${b < 0 ? '−' : '+'} ${fmt(Math.abs(b))}`;
}

/** Slope & intercept: drag two points, or use the m/b sliders. */
export function SlopeViz() {
  const range = 8;
  const [mode, setMode] = useState<'points' | 'sliders'>('points');
  const [P, setP] = useState<Pt[]>([
    { x: -2, y: -1 },
    { x: 3, y: 2 },
  ]);
  const [m, setM] = useState(0.5);
  const [b, setB] = useState(1);
  const { svgRef, plane, start, svgProps } = useGridDrag(range, 1, (key, p) => setP((ps) => ps.map((q, i) => (String(i) === key ? p : q))));

  let slope: number;
  let intercept: number;
  let p1: Pt;
  let p2: Pt;
  if (mode === 'points') {
    [p1, p2] = P;
    slope = p2.x === p1.x ? NaN : (p2.y - p1.y) / (p2.x - p1.x);
    intercept = p1.y - slope * p1.x;
  } else {
    slope = m;
    intercept = b;
    p1 = { x: 0, y: b };
    p2 = { x: 1, y: b + m };
  }
  const vertical = Number.isNaN(slope);
  const lineEnds = vertical
    ? [plane.toPx({ x: p1.x, y: -range }), plane.toPx({ x: p1.x, y: range })]
    : [plane.toPx({ x: -range, y: intercept - slope * range }), plane.toPx({ x: range, y: intercept + slope * range })];
  const corner = plane.toPx({ x: p2.x, y: p1.y });
  const a = plane.toPx(p1);
  const c = plane.toPx(p2);
  const eq = vertical ? `x = ${fmt(p1.x)}` : lineEquation(slope, intercept);
  const ratios = [1, 2, 4].map((x) => (vertical ? NaN : (intercept + slope * x) / x));
  const proportional = !vertical && Math.abs(intercept) < 1e-9;

  return (
    <VizFrame
      controls={
        <>
          <div className="inline-flex gap-1 p-0.5 rounded-lg bg-raised border border-line">
            {(['points', 'sliders'] as const).map((k) => (
              <button key={k} onClick={() => setMode(k)} className={clsx('h-7 px-3 rounded-md text-xs capitalize', mode === k ? 'bg-surface text-ink border border-line' : 'text-muted')}>
                {k === 'points' ? 'Drag points' : 'Set m and b'}
              </button>
            ))}
          </div>
          {mode === 'sliders' && (
            <>
              <Slider label="Slope m" value={m} min={-4} max={4} step={0.25} onChange={setM} format={(v) => fmt(v)} />
              <Slider label="y-intercept b" value={b} min={-6} max={6} step={0.5} onChange={setB} format={(v) => fmt(v)} />
            </>
          )}
          <Readout
            items={[
              { label: 'Equation', value: eq, tone: 'accent' },
              { label: 'Slope (rise ÷ run)', value: mode === 'points' ? `${fmt(p2.y - p1.y)} ÷ ${fmt(p2.x - p1.x)} = ${vertical ? 'undef.' : frac(p2.y - p1.y, p2.x - p1.x)}` : fmt(slope), tone: 'teal' },
              { label: 'y-intercept', value: vertical ? 'none' : `(0, ${fmt(intercept)})` },
              { label: 'Proportional?', value: proportional ? 'Yes (through origin)' : 'No', tone: proportional ? 'teal' : 'amber' },
            ]}
          />
          <div className="text-2xs text-faint num">y ÷ x at x = 1, 2, 4: {ratios.map((r) => (Number.isNaN(r) ? '—' : fmt(r))).join(' · ')}</div>
        </>
      }
      caption="Slope is rise over run: how much y changes for each one-step increase in x. A line is proportional only if it passes through the origin — then y ÷ x is the same everywhere."
    >
      <svg ref={svgRef} viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full max-w-[400px]" role="img" aria-label={`Line ${eq}`} {...svgProps}>
        <Grid size={SIZE} range={range} />
        <line x1={lineEnds[0].x} y1={lineEnds[0].y} x2={lineEnds[1].x} y2={lineEnds[1].y} stroke="rgb(var(--accent))" strokeWidth={2} />
        {!vertical && (
          <>
            <line x1={a.x} y1={a.y} x2={corner.x} y2={corner.y} stroke="rgb(var(--teal))" strokeWidth={2} strokeDasharray="4 3" />
            <line x1={corner.x} y1={corner.y} x2={c.x} y2={c.y} stroke="rgb(var(--amber))" strokeWidth={2} strokeDasharray="4 3" />
            <text x={(a.x + corner.x) / 2} y={corner.y + (c.y < corner.y ? 14 : -6)} fontSize={10} textAnchor="middle" fill="rgb(var(--teal))">
              run {fmt(p2.x - p1.x)}
            </text>
            <text x={corner.x + 6} y={(corner.y + c.y) / 2} fontSize={10} fill="rgb(var(--amber))">
              rise {fmt(p2.y - p1.y)}
            </text>
          </>
        )}
        {!vertical && <circle cx={plane.toPx({ x: 0, y: intercept }).x} cy={plane.toPx({ x: 0, y: intercept }).y} r={4} fill="none" stroke="rgb(var(--violet))" strokeWidth={2} />}
        {mode === 'points' &&
          P.map((p, i) => (
            <Handle key={i} name={`Point ${i + 1}`} x={plane.toPx(p).x} y={plane.toPx(p).y} label={`(${fmt(p.x)}, ${fmt(p.y)})`} onPointerDown={start(String(i))} onKey={(dx, dy) => setP((ps) => ps.map((q, j) => (j === i ? { x: clamp(q.x + dx, -range, range), y: clamp(q.y + dy, -range, range) } : q)))} />
          ))}
      </svg>
    </VizFrame>
  );
}

/** Distance, midpoint, and slope between two draggable points. */
export function CoordinateViz() {
  const range = 8;
  const [P, setP] = useState<Pt[]>([
    { x: -4, y: -2 },
    { x: 2, y: 6 },
  ]);
  const { svgRef, plane, start, svgProps } = useGridDrag(range, 1, (key, p) => setP((ps) => ps.map((q, i) => (String(i) === key ? p : q))));
  const [A, B] = P;
  const dx = B.x - A.x;
  const dy = B.y - A.y;
  const d = Math.hypot(dx, dy);
  const mid = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
  const slope = dx === 0 ? NaN : dy / dx;
  const perp = dy === 0 ? NaN : -dx / dy;
  const a = plane.toPx(A);
  const b = plane.toPx(B);
  const c = plane.toPx({ x: B.x, y: A.y });
  const mp = plane.toPx(mid);
  const sq = Math.round(d * d);
  const exact = Number.isInteger(d) ? fmt(d) : `√${sq} ≈ ${fmt(d)}`;

  return (
    <VizFrame
      controls={
        <Readout
          items={[
            { label: 'Horizontal leg', value: fmt(Math.abs(dx)), tone: 'teal' },
            { label: 'Vertical leg', value: fmt(Math.abs(dy)), tone: 'amber' },
            { label: 'Distance', value: exact, tone: 'accent' },
            { label: 'Midpoint', value: `(${fmt(mid.x)}, ${fmt(mid.y)})` },
            { label: 'Slope AB', value: Number.isNaN(slope) ? 'undefined' : frac(dy, dx) },
            { label: 'Perpendicular slope', value: Number.isNaN(perp) ? 'undefined' : dx === 0 ? '0' : frac(-dx, dy) },
          ]}
        />
      }
      caption={`Distance = √(${fmt(Math.abs(dx))}² + ${fmt(Math.abs(dy))}²) — the Pythagorean theorem on the dashed right triangle. The midpoint averages the coordinates.`}
    >
      <svg ref={svgRef} viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full max-w-[400px]" role="img" aria-label={`Points A(${A.x}, ${A.y}) and B(${B.x}, ${B.y}), distance ${fmt(d)}`} {...svgProps}>
        <Grid size={SIZE} range={range} />
        <polygon points={`${a.x},${a.y} ${c.x},${c.y} ${b.x},${b.y}`} fill="rgb(var(--accent) / 0.06)" />
        <line x1={a.x} y1={a.y} x2={c.x} y2={c.y} stroke="rgb(var(--teal))" strokeWidth={2} strokeDasharray="4 3" />
        <line x1={c.x} y1={c.y} x2={b.x} y2={b.y} stroke="rgb(var(--amber))" strokeWidth={2} strokeDasharray="4 3" />
        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="rgb(var(--accent))" strokeWidth={2.5} />
        <circle cx={mp.x} cy={mp.y} r={4.5} fill="rgb(var(--violet))" />
        <text x={mp.x + 8} y={mp.y + 14} fontSize={10} fill="rgb(var(--violet))">
          M
        </text>
        {P.map((p, i) => (
          <Handle key={i} name={`Point ${'AB'[i]}`} x={plane.toPx(p).x} y={plane.toPx(p).y} label={`${'AB'[i]}(${fmt(p.x)}, ${fmt(p.y)})`} onPointerDown={start(String(i))} onKey={(ddx, ddy) => setP((ps) => ps.map((q, j) => (j === i ? { x: clamp(q.x + ddx, -range, range), y: clamp(q.y + ddy, -range, range) } : q)))} />
        ))}
      </svg>
    </VizFrame>
  );
}

type Op = { label: string; rule: string; f: (p: Pt) => Pt };

/** Rigid transformations (and dilations) of a draggable triangle on a grid. */
export function TransformationsViz() {
  const range = 8;
  const [pre, setPre] = useState<Pt[]>([
    { x: 1, y: 1 },
    { x: 4, y: 1 },
    { x: 1, y: 3 },
  ]);
  const [ops, setOps] = useState<Op[]>([]);
  const [tx, setTx] = useState(2);
  const [ty, setTy] = useState(-3);
  const { svgRef, plane, start, svgProps } = useGridDrag(range, 1, (key, p) => setPre((ps) => ps.map((q, i) => (String(i) === key ? p : q))));
  const OPS: Op[] = [
    { label: 'Reflect in x-axis', rule: '(x, y) → (x, −y)', f: (p) => ({ x: p.x, y: -p.y }) },
    { label: 'Reflect in y-axis', rule: '(x, y) → (−x, y)', f: (p) => ({ x: -p.x, y: p.y }) },
    { label: 'Rotate 90° CCW', rule: '(x, y) → (−y, x)', f: (p) => ({ x: -p.y, y: p.x }) },
    { label: 'Rotate 180°', rule: '(x, y) → (−x, −y)', f: (p) => ({ x: -p.x, y: -p.y }) },
    { label: 'Dilate ×2 (origin)', rule: '(x, y) → (2x, 2y)', f: (p) => ({ x: 2 * p.x, y: 2 * p.y }) },
  ];
  const image = pre.map((p) => ops.reduce((acc, o) => o.f(acc), p));
  const rigid = ops.every((o) => !o.label.startsWith('Dilate'));
  const toPts = (ps: Pt[]) => ps.map((p) => plane.toPx(p)).map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <VizFrame
      controls={
        <>
          <div className="grid grid-cols-2 gap-1.5">
            {OPS.map((o) => (
              <button key={o.label} className="btn-secondary btn-sm !h-8 !justify-start" onClick={() => setOps((x) => [...x, o])} title={o.rule}>
                {o.label}
              </button>
            ))}
            <button className="btn-secondary btn-sm !h-8 !justify-start" onClick={() => setOps((x) => [...x, { label: `Translate (${tx}, ${ty})`, rule: `(x, y) → (x ${tx < 0 ? '−' : '+'} ${Math.abs(tx)}, y ${ty < 0 ? '−' : '+'} ${Math.abs(ty)})`, f: (p) => ({ x: p.x + tx, y: p.y + ty }) }])}>
              Translate
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Δx" value={tx} min={-6} max={6} onChange={setTx} />
            <Slider label="Δy" value={ty} min={-6} max={6} onChange={setTy} />
          </div>
          <div className="text-xs">
            <div className="flex items-center justify-between mb-1">
              <span className="label">Sequence</span>
              <button className="text-2xs text-accent disabled:opacity-40" disabled={!ops.length} onClick={() => setOps([])}>
                Reset
              </button>
            </div>
            {ops.length === 0 ? <p className="text-muted">Apply a transformation.</p> : (
              <ol className="space-y-0.5 text-muted">
                {ops.map((o, i) => (
                  <li key={i} className="num">
                    {i + 1}. {o.label} <span className="text-faint">{o.rule}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
          <table className="w-full text-xs num">
            <tbody>
              {pre.map((p, i) => (
                <tr key={i}>
                  <td className="text-teal">{'ABC'[i]}({p.x}, {p.y})</td>
                  <td className="text-faint">→</td>
                  <td className="text-accent text-right">
                    {'ABC'[i]}′({fmt(image[i].x)}, {fmt(image[i].y)})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      }
      caption={rigid ? 'Rigid motions keep every length and angle: the image is congruent to the original.' : 'A dilation changes size, so the image is similar but not congruent.'}
    >
      <svg ref={svgRef} viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full max-w-[400px]" role="img" aria-label="Triangle and its transformed image on a coordinate grid" {...svgProps}>
        <Grid size={SIZE} range={range} />
        <polygon points={toPts(image)} fill="rgb(var(--accent) / 0.15)" stroke="rgb(var(--accent))" strokeWidth={1.75} />
        <polygon points={toPts(pre)} fill="rgb(var(--teal) / 0.12)" stroke="rgb(var(--teal))" strokeWidth={1.5} strokeDasharray={ops.length ? '4 3' : undefined} />
        {image.map((p, i) => {
          const q = plane.toPx(p);
          return (
            <text key={i} x={q.x + 5} y={q.y - 5} fontSize={10} fontWeight={600} fill="rgb(var(--accent))">
              {'ABC'[i]}′
            </text>
          );
        })}
        {pre.map((p, i) => (
          <Handle key={i} name={`Vertex ${'ABC'[i]}`} x={plane.toPx(p).x} y={plane.toPx(p).y} label={'ABC'[i]} color="rgb(var(--teal))" onPointerDown={start(String(i))} onKey={(dx, dy) => setPre((ps) => ps.map((q, j) => (j === i ? { x: clamp(q.x + dx, -range, range), y: clamp(q.y + dy, -range, range) } : q)))} />
        ))}
      </svg>
    </VizFrame>
  );
}
