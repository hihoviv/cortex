import clsx from 'clsx';
import { useRef, useState } from 'react';
import { angleAt, clamp, dist, fmt, Handle, Readout, Slider, useSvgDrag, VizFrame, type Pt } from './common';

const poly = (pts: Pt[]) => pts.map((p) => `${p.x},${p.y}`).join(' ');
const area = (a: Pt, b: Pt, c: Pt) => Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;

/**
 * Similarity: drag the vertices of △ABC; △A′B′C′ is its dilation by k
 * (then rotated and moved aside so the correspondence must be read from
 * the labels, not from position). Side ratios and area ratio are computed live.
 */
export function SimilarityViz() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [pts, setPts] = useState<Pt[]>([
    { x: 40, y: 220 },
    { x: 150, y: 220 },
    { x: 70, y: 140 },
  ]);
  const [k, setK] = useState(1.5);
  const [rotate, setRotate] = useState(false);
  const { start, svgProps } = useSvgDrag(svgRef, (key, x, y) => {
    const i = Number(key);
    setPts((p) => p.map((q, j) => (j === i ? { x: clamp(x, 10, 190), y: clamp(y, 20, 280) } : q)));
  });

  // Image: dilate about A, rotate 180° optionally, then translate to the right half.
  const [A, B, C] = pts;
  const dil = pts.map((p) => ({ x: A.x + (p.x - A.x) * k, y: A.y + (p.y - A.y) * k }));
  const cx = (dil[0].x + dil[1].x + dil[2].x) / 3;
  const cy = (dil[0].y + dil[1].y + dil[2].y) / 3;
  const img = dil.map((p) => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const r = rotate ? { x: -dx, y: -dy } : { x: dx, y: dy };
    return { x: 330 + r.x, y: 160 + r.y };
  });
  const sides = [
    ['AB', dist(A, B), dist(img[0], img[1])],
    ['BC', dist(B, C), dist(img[1], img[2])],
    ['CA', dist(C, A), dist(img[2], img[0])],
  ] as const;
  const unit = 20; // px per unit length for display
  const angles = [angleAt(C, A, B), angleAt(A, B, C), angleAt(B, C, A)];
  const imgAngles = [angleAt(img[2], img[0], img[1]), angleAt(img[0], img[1], img[2]), angleAt(img[1], img[2], img[0])];
  const areaRatio = area(img[0], img[1], img[2]) / area(A, B, C);

  return (
    <VizFrame
      controls={
        <>
          <Slider label="Scale factor k" value={k} min={0.5} max={2.5} step={0.1} onChange={setK} format={(v) => `×${v.toFixed(1)}`} />
          <label className="flex items-center gap-2 text-xs text-muted">
            <input type="checkbox" checked={rotate} onChange={(e) => setRotate(e.target.checked)} className="accent-[rgb(var(--accent))]" /> Rotate the image 180° (match by letters, not position)
          </label>
          <table className="w-full text-xs num">
            <thead>
              <tr className="text-faint">
                <th className="text-left font-normal">Side</th>
                <th className="text-right font-normal">△ABC</th>
                <th className="text-right font-normal">△A′B′C′</th>
                <th className="text-right font-normal">Ratio</th>
              </tr>
            </thead>
            <tbody>
              {sides.map(([n, a, b]) => (
                <tr key={n}>
                  <td className="py-0.5">{n}</td>
                  <td className="text-right">{fmt(a / unit, 1)}</td>
                  <td className="text-right">{fmt(b / unit, 1)}</td>
                  <td className="text-right text-teal font-semibold">{fmt(b / a, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Readout
            items={[
              { label: 'Angles A, B, C', value: angles.map((x) => `${fmt(x, 0)}°`).join(' · ') },
              { label: 'Angles A′, B′, C′', value: imgAngles.map((x) => `${fmt(x, 0)}°`).join(' · ') },
              { label: 'Area ratio', value: `${fmt(areaRatio, 2)}`, tone: 'amber' },
              { label: 'k²', value: fmt(k * k, 2), tone: 'amber' },
            ]}
          />
        </>
      }
      caption="Every side ratio equals k, every angle is unchanged, and the area ratio equals k² — whatever shape you drag ABC into."
    >
      <svg ref={svgRef} viewBox="0 0 460 300" className="w-full max-w-[480px]" role="img" aria-label={`Triangle ABC and its image scaled by ${k.toFixed(1)}`} {...svgProps}>
        <line x1={200} y1={10} x2={200} y2={290} stroke="rgb(var(--line))" strokeDasharray="3 4" />
        <polygon points={poly(pts)} fill="rgb(var(--teal) / 0.12)" stroke="rgb(var(--teal))" strokeWidth={1.5} />
        <polygon points={poly(img)} fill="rgb(var(--accent) / 0.1)" stroke="rgb(var(--accent))" strokeWidth={1.5} />
        {img.map((p, i) => (
          <text key={i} x={p.x + (p.x > 330 ? 8 : -16)} y={p.y + (p.y > 160 ? 14 : -6)} fontSize={11} fontWeight={600} fill="rgb(var(--accent))">
            {'ABC'[i]}′
          </text>
        ))}
        {pts.map((p, i) => (
          <Handle key={i} name={`Vertex ${'ABC'[i]}`} x={p.x} y={p.y} label={'ABC'[i]} color="rgb(var(--teal))" onPointerDown={start(String(i))} onKey={(dx, dy) => setPts((ps) => ps.map((q, j) => (j === i ? { x: clamp(q.x + dx * 5, 10, 190), y: clamp(q.y - dy * 5, 20, 280) } : q)))} />
        ))}
      </svg>
    </VizFrame>
  );
}

/**
 * SSA ambiguous case vs SAS. With angle A, side b = AC, and side a = BC
 * opposite A, vertex B lies on the ray from A where the circle of radius a
 * around C crosses it: x = b·cosA ± √(a² − b²·sin²A).
 */
export function CongruenceViz() {
  const [mode, setMode] = useState<'SSA' | 'SAS'>('SSA');
  const [A, setA] = useState(35);
  const [b, setB] = useState(6);
  const [a, setAside] = useState(4.2);
  const [c, setC] = useState(7);
  const S = 34; // px per unit
  const O = { x: 30, y: 250 };
  const rad = (A * Math.PI) / 180;
  const Cpt = { x: O.x + b * Math.cos(rad) * S, y: O.y - b * Math.sin(rad) * S };
  const h = b * Math.sin(rad);
  const disc = a * a - h * h;
  let solutions: number[] = [];
  if (mode === 'SSA') {
    if (disc >= -1e-9) {
      const r = Math.sqrt(Math.max(0, disc));
      solutions = [b * Math.cos(rad) - r, b * Math.cos(rad) + r].filter((x) => x > 1e-6);
      if (Math.abs(r) < 1e-6) solutions = solutions.slice(0, 1);
      solutions = [...new Set(solutions.map((x) => Math.round(x * 1000) / 1000))];
    }
  } else solutions = [c];
  const colors = ['var(--accent)', 'var(--rose)'];

  return (
    <VizFrame
      controls={
        <>
          <div className="inline-flex gap-1 p-0.5 rounded-lg bg-raised border border-line">
            {(['SSA', 'SAS'] as const).map((m) => (
              <button key={m} onClick={() => setMode(m)} className={clsx('h-7 px-3 rounded-md text-xs', mode === m ? 'bg-surface text-ink border border-line' : 'text-muted')}>
                {m}
              </button>
            ))}
          </div>
          <Slider label="Angle A" value={A} min={15} max={80} onChange={setA} format={(v) => `${v}°`} />
          <Slider label="Side b = AC" value={b} min={3} max={8} step={0.1} onChange={setB} format={(v) => v.toFixed(1)} />
          {mode === 'SSA' ? (
            <Slider label="Side a = BC (opposite A)" value={a} min={1} max={9} step={0.1} onChange={setAside} format={(v) => v.toFixed(1)} />
          ) : (
            <Slider label="Side c = AB (angle A is between b and c)" value={c} min={2} max={11} step={0.1} onChange={setC} format={(v) => v.toFixed(1)} />
          )}
          <Readout
            items={[
              { label: 'Triangles possible', value: String(solutions.length), tone: solutions.length === 2 ? 'rose' : solutions.length === 1 ? 'teal' : 'amber' },
              { label: 'Height b·sin A', value: fmt(h, 2) },
            ]}
          />
        </>
      }
      caption={
        mode === 'SSA'
          ? solutions.length === 2
            ? 'Two different triangles share the same two sides and non-included angle — so SSA cannot prove congruence.'
            : solutions.length === 1
              ? 'Here only one triangle fits, but that depends on the numbers. Make a shorter than b (but longer than the height) to see two.'
              : 'Side a is shorter than the height, so it cannot reach the ray — no triangle.'
          : 'With the angle between the two sides, the third vertex is fixed: exactly one triangle. That is why SAS works.'
      }
    >
      <svg viewBox="0 0 420 280" className="w-full max-w-[460px]" role="img" aria-label={`${mode} construction with ${solutions.length} possible triangles`}>
        <line x1={O.x} y1={O.y} x2={410} y2={O.y} stroke="rgb(var(--faint))" strokeDasharray="4 4" />
        {mode === 'SSA' && <circle cx={Cpt.x} cy={Cpt.y} r={a * S} fill="none" stroke="rgb(var(--amber) / 0.6)" strokeDasharray="3 4" />}
        {solutions.map((x, i) => {
          const B = { x: O.x + x * S, y: O.y };
          return (
            <g key={i}>
              <polygon points={poly([O, B, Cpt])} fill={`rgb(${colors[i]} / 0.1)`} stroke={`rgb(${colors[i]})`} strokeWidth={1.75} />
              <circle cx={B.x} cy={B.y} r={4} fill={`rgb(${colors[i]})`} />
              <text x={B.x - 4} y={B.y + 16} fontSize={11} fontWeight={600} fill={`rgb(${colors[i]})`}>
                B{solutions.length > 1 ? (i === 0 ? '₁' : '₂') : ''}
              </text>
            </g>
          );
        })}
        <line x1={O.x} y1={O.y} x2={Cpt.x} y2={Cpt.y} stroke="rgb(var(--ink))" strokeWidth={2} />
        <circle cx={O.x} cy={O.y} r={4} fill="rgb(var(--ink))" />
        <circle cx={Cpt.x} cy={Cpt.y} r={4} fill="rgb(var(--ink))" />
        <text x={O.x - 4} y={O.y + 16} fontSize={11} fontWeight={600} fill="rgb(var(--ink))">A</text>
        <text x={Cpt.x + 6} y={Cpt.y - 6} fontSize={11} fontWeight={600} fill="rgb(var(--ink))">C</text>
        <text x={O.x + 36} y={O.y - 6} fontSize={10} fill="rgb(var(--muted))">{A}°</text>
      </svg>
    </VizFrame>
  );
}
