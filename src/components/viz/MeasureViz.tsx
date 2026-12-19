import clsx from 'clsx';
import { useRef, useState } from 'react';
import { clamp, fmt, Handle, Readout, Slider, useSvgDrag, VizFrame } from './common';

/** Area vs perimeter: drag the corner of a rectangle on a unit grid. */
export function AreaViz() {
  const svgRef = useRef<SVGSVGElement>(null);
  const U = 24;
  const O = { x: 24, y: 24 };
  const [w, setW] = useState(6);
  const [h, setH] = useState(4);
  const [fixedP, setFixedP] = useState(false);
  const [log, setLog] = useState<{ w: number; h: number }[]>([]);
  const P = 2 * (w + h);
  const apply = (nw: number, nh: number) => {
    if (fixedP) {
      const half = 10; // perimeter 20
      nw = clamp(nw, 1, half - 1);
      nh = half - nw;
    }
    setW(clamp(nw, 1, 14));
    setH(clamp(nh, 1, 9));
  };
  const { start, svgProps } = useSvgDrag(svgRef, (_, x, y) => apply(Math.round((x - O.x) / U), Math.round((y - O.y) / U)));
  const record = () => setLog((l) => (l.some((r) => r.w === w && r.h === h) ? l : [...l, { w, h }].slice(-6)));

  return (
    <VizFrame
      controls={
        <>
          <label className="flex items-center gap-2 text-xs text-muted">
            <input type="checkbox" checked={fixedP} onChange={(e) => { setFixedP(e.target.checked); if (e.target.checked) { const nw = clamp(w, 1, 9); setW(nw); setH(10 - nw); } }} className="accent-[rgb(var(--accent))]" />
            Lock the perimeter at 20 units
          </label>
          <Readout
            items={[
              { label: 'Perimeter (around)', value: `${P} units`, tone: 'accent' },
              { label: 'Area (covering)', value: `${w * h} sq units`, tone: 'teal' },
              { label: 'Width × height', value: `${w} × ${h}` },
              { label: 'Formula', value: `2(${w}+${h}) vs ${w}·${h}` },
            ]}
          />
          <button className="btn-secondary btn-sm" onClick={record}>
            Record this rectangle
          </button>
          {log.length > 0 && (
            <table className="w-full text-xs num">
              <thead>
                <tr className="text-faint"><th className="text-left font-normal">Size</th><th className="text-right font-normal">Perimeter</th><th className="text-right font-normal">Area</th></tr>
              </thead>
              <tbody>
                {log.map((r) => (
                  <tr key={`${r.w}x${r.h}`}><td>{r.w} × {r.h}</td><td className="text-right text-accent">{2 * (r.w + r.h)}</td><td className="text-right text-teal">{r.w * r.h}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      }
      caption={fixedP ? 'Same perimeter, different areas: the closer to a square, the larger the area.' : 'Perimeter counts the unit edges around the boundary; area counts the unit squares inside.'}
    >
      <svg ref={svgRef} viewBox="0 0 400 270" className="w-full max-w-[440px]" role="img" aria-label={`Rectangle ${w} by ${h}: perimeter ${P}, area ${w * h}`} {...svgProps}>
        {Array.from({ length: 15 }, (_, i) => <line key={`v${i}`} x1={O.x + i * U} y1={O.y} x2={O.x + i * U} y2={O.y + 9 * U} stroke="rgb(var(--line))" strokeWidth={0.6} />)}
        {Array.from({ length: 10 }, (_, i) => <line key={`h${i}`} x1={O.x} y1={O.y + i * U} x2={O.x + 14 * U} y2={O.y + i * U} stroke="rgb(var(--line))" strokeWidth={0.6} />)}
        {Array.from({ length: w * h }, (_, i) => (
          <rect key={i} x={O.x + (i % w) * U + 2} y={O.y + Math.floor(i / w) * U + 2} width={U - 4} height={U - 4} rx={2} fill="rgb(var(--teal) / 0.18)" />
        ))}
        <rect x={O.x} y={O.y} width={w * U} height={h * U} fill="none" stroke="rgb(var(--accent))" strokeWidth={3} />
        <Handle name="Rectangle corner" x={O.x + w * U} y={O.y + h * U} label={`${w}×${h}`} onPointerDown={start('c')} onKey={(dx, dy) => apply(w + dx, h - dy)} />
      </svg>
    </VizFrame>
  );
}

/**
 * Proportions: compare scaling a 2 × 3 photo by ADDING the same amount to
 * both sides versus MULTIPLYING both sides by the same factor.
 */
export function ProportionsViz() {
  const [mode, setMode] = useState<'compare' | 'area'>('compare');
  const [n, setN] = useState(2);
  const [k, setK] = useState(2);
  const w0 = 2;
  const h0 = 3;
  const add = { w: w0 + n, h: h0 + n };
  const mul = { w: w0 * k, h: h0 * k };
  const U = 14;
  const ratio = (r: { w: number; h: number }) => r.w / r.h;
  const Face = ({ x, y, w, h, color }: { x: number; y: number; w: number; h: number; color: string }) => (
    <g>
      <rect x={x} y={y} width={w * U} height={h * U} rx={3} fill={`rgb(${color} / 0.14)`} stroke={`rgb(${color})`} strokeWidth={1.5} />
      {/* a simple "photo" figure so distortion is visible */}
      <circle cx={x + (w * U) / 2} cy={y + h * U * 0.36} r={Math.min(w, h) * U * 0.16} fill={`rgb(${color} / 0.5)`} />
      <rect x={x + w * U * 0.3} y={y + h * U * 0.56} width={w * U * 0.4} height={h * U * 0.3} rx={2} fill={`rgb(${color} / 0.35)`} />
    </g>
  );

  return (
    <VizFrame
      controls={
        <>
          <div className="inline-flex gap-1 p-0.5 rounded-lg bg-raised border border-line">
            {(['compare', 'area'] as const).map((m) => (
              <button key={m} onClick={() => setMode(m)} className={clsx('h-7 px-3 rounded-md text-xs', mode === m ? 'bg-surface text-ink border border-line' : 'text-muted')}>
                {m === 'compare' ? 'Add vs. multiply' : 'Scale & area'}
              </button>
            ))}
          </div>
          {mode === 'compare' ? (
            <>
              <Slider label="Add to both sides" value={n} min={0} max={6} onChange={setN} format={(v) => `+${v}`} />
              <Slider label="Multiply both sides" value={k} min={1} max={3} step={0.5} onChange={setK} format={(v) => `×${v}`} />
              <Readout
                items={[
                  { label: 'Original ratio w : h', value: `${w0} : ${h0} = ${fmt(ratio({ w: w0, h: h0 }))}` },
                  { label: 'After adding', value: `${add.w} : ${add.h} = ${fmt(ratio(add))}`, tone: Math.abs(ratio(add) - ratio({ w: w0, h: h0 })) < 1e-9 ? 'teal' : 'rose' },
                  { label: 'After multiplying', value: `${fmt(mul.w)} : ${fmt(mul.h)} = ${fmt(ratio(mul))}`, tone: 'teal' },
                  { label: 'Shape kept?', value: n === 0 ? 'both' : 'only ×', tone: 'teal' },
                ]}
              />
            </>
          ) : (
            <>
              <Slider label="Scale factor k" value={k} min={1} max={3} step={1} onChange={setK} format={(v) => `×${v}`} />
              <Readout
                items={[
                  { label: 'Length factor', value: `×${k}`, tone: 'accent' },
                  { label: 'Area factor', value: `×${k * k}`, tone: 'amber' },
                  { label: 'Original area', value: `${w0 * h0}` },
                  { label: 'New area', value: `${w0 * h0 * k * k}` },
                ]}
              />
            </>
          )}
        </>
      }
      caption={
        mode === 'compare'
          ? 'Adding the same amount to both sides changes the ratio, so the picture gets distorted. Multiplying both sides by one factor keeps the ratio — that is what proportional means.'
          : `Multiplying both sides by ${k} fits ${k * k} copies of the original inside: area scales by k².`
      }
    >
      <svg viewBox="0 0 440 300" className="w-full max-w-[480px]" role="img" aria-label="Original photo compared with scaled versions">
        {mode === 'compare' ? (
          <>
            <text x={20} y={22} fontSize={11} fill="rgb(var(--muted))">Original</text>
            <Face x={20} y={32} w={w0} h={h0} color="var(--faint)" />
            <text x={90} y={22} fontSize={11} fill="rgb(var(--rose))">Add +{n}</text>
            <Face x={90} y={32} w={add.w} h={add.h} color="var(--rose)" />
            <text x={90 + add.w * U + 24} y={22} fontSize={11} fill="rgb(var(--teal))">Multiply ×{k}</text>
            <Face x={90 + add.w * U + 24} y={32} w={mul.w} h={mul.h} color="var(--teal)" />
          </>
        ) : (
          <>
            <Face x={20} y={30} w={w0} h={h0} color="var(--faint)" />
            {Array.from({ length: k * k }, (_, i) => (
              <rect key={i} x={110 + (i % k) * w0 * U * 1.6} y={30 + Math.floor(i / k) * h0 * U * 1.6} width={w0 * U * 1.6} height={h0 * U * 1.6} fill="rgb(var(--amber) / 0.1)" stroke="rgb(var(--amber) / 0.6)" strokeDasharray="3 3" />
            ))}
            <rect x={110} y={30} width={w0 * k * U * 1.6} height={h0 * k * U * 1.6} fill="none" stroke="rgb(var(--accent))" strokeWidth={2} />
          </>
        )}
      </svg>
    </VizFrame>
  );
}
