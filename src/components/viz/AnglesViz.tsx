import clsx from 'clsx';
import { useState } from 'react';
import { arcPath, fmt, Readout, Slider, VizFrame } from './common';

type PairType = 'corresponding' | 'alternate-interior' | 'co-interior' | 'alternate-exterior' | 'vertical';

const PAIRS: Record<PairType, { label: string; pairs: [number, number][]; rule: string; equal: boolean }> = {
  corresponding: { label: 'Corresponding', pairs: [[2, 6], [1, 5], [3, 7], [4, 8]], rule: 'Same position at each intersection', equal: true },
  'alternate-interior': { label: 'Alternate interior', pairs: [[4, 5], [3, 6]], rule: 'Between the lines, opposite sides of the transversal', equal: true },
  'co-interior': { label: 'Co-interior', pairs: [[4, 6], [3, 5]], rule: 'Between the lines, same side of the transversal', equal: false },
  'alternate-exterior': { label: 'Alternate exterior', pairs: [[1, 8], [2, 7]], rule: 'Outside the lines, opposite sides', equal: true },
  vertical: { label: 'Vertical', pairs: [[1, 4], [2, 3]], rule: 'Opposite each other at one intersection', equal: true },
};

/**
 * Two lines cut by a transversal. Angle measures are computed exactly from the
 * transversal direction θ and the (optional) tilt φ of the lower line, so the
 * student can see the pair relationships hold only when the lines are parallel.
 */
export function AnglesViz({ initialType = 'corresponding' }: { initialType?: PairType }) {
  const [theta, setTheta] = useState(62);
  const [tilt, setTilt] = useState(0);
  const [type, setType] = useState<PairType>(initialType);
  const [pairIdx, setPairIdx] = useState(0);

  const W = 420;
  const H = 300;
  const top = { x: 190, y: 95 };
  // Transversal through `top` with direction θ (math degrees, pointing up-right when θ < 90).
  const rad = (d: number) => (d * Math.PI) / 180;
  const dir = { x: Math.cos(rad(theta)), y: -Math.sin(rad(theta)) };
  // Lower line passes through (210, 205) with tilt φ; intersect with transversal.
  const lowAnchor = { x: 210, y: 205 };
  const ldir = { x: Math.cos(rad(tilt)), y: -Math.sin(rad(tilt)) };
  const denom = dir.x * ldir.y - dir.y * ldir.x;
  const t = ((lowAnchor.x - top.x) * ldir.y - (lowAnchor.y - top.y) * ldir.x) / denom;
  const bot = { x: top.x + dir.x * t, y: top.y + dir.y * t };

  const measures = (phi: number) => {
    const ur = theta - phi;
    return { UL: 180 - ur, UR: ur, LL: ur, LR: 180 - ur };
  };
  const mTop = measures(0);
  const mBot = measures(tilt);
  const angleOf: Record<number, number> = { 1: mTop.UL, 2: mTop.UR, 3: mTop.LL, 4: mTop.LR, 5: mBot.UL, 6: mBot.UR, 7: mBot.LL, 8: mBot.LR };
  const region = (n: number): [number, number] => {
    const phi = n <= 4 ? 0 : tilt;
    const k = (n - 1) % 4;
    return k === 0 ? [theta, 180 + phi] : k === 1 ? [phi, theta] : k === 2 ? [180 + phi, 180 + theta] : [180 + theta, 360 + phi];
  };
  const labelPos = (n: number) => {
    const [a1, a2] = region(n);
    const mid = rad((a1 + a2) / 2);
    const P = n <= 4 ? top : bot;
    return { x: P.x + 40 * Math.cos(mid), y: P.y - 40 * Math.sin(mid) };
  };

  const def = PAIRS[type];
  const pair = def.pairs[pairIdx % def.pairs.length];
  const [a, b] = pair.map((n) => angleOf[n]);
  const parallel = tilt === 0;
  const holds = def.equal ? Math.abs(a - b) < 0.01 : Math.abs(a + b - 180) < 0.01;
  const far = 400;

  return (
    <VizFrame
      controls={
        <>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(PAIRS) as PairType[]).map((k) => (
              <button key={k} onClick={() => { setType(k); setPairIdx(0); }} className={clsx('h-7 px-2.5 rounded-md border text-xs', type === k ? 'border-accent bg-accent/10 text-ink' : 'border-line text-muted hover:border-faint/50')} aria-pressed={type === k}>
                {PAIRS[k].label}
              </button>
            ))}
          </div>
          <button className="btn-ghost btn-sm" onClick={() => setPairIdx((i) => i + 1)} disabled={def.pairs.length < 2}>
            Show another {def.label.toLowerCase()} pair
          </button>
          <Slider label="Transversal angle" value={theta} min={25} max={155} onChange={setTheta} format={(v) => `${v}°`} />
          <Slider label="Tilt the lower line" value={tilt} min={-20} max={20} onChange={setTilt} format={(v) => (v === 0 ? 'parallel' : `${v}°`)} />
          <Readout
            items={[
              { label: `∠${pair[0]}`, value: `${fmt(a, 0)}°`, tone: 'accent' },
              { label: `∠${pair[1]}`, value: `${fmt(b, 0)}°`, tone: 'teal' },
              { label: def.equal ? 'Equal?' : 'Sum', value: def.equal ? (holds ? 'Yes' : 'No') : `${fmt(a + b, 0)}°`, tone: holds ? 'teal' : 'rose' },
              { label: 'Lines', value: parallel ? 'Parallel' : 'Not parallel', tone: parallel ? 'teal' : 'amber' },
            ]}
          />
        </>
      }
      caption={
        <>
          <span className="text-ink font-medium">{def.label}:</span> {def.rule}. {def.equal ? 'They are equal' : 'They add to 180°'} <em>when the lines are parallel</em>.{!parallel && ' Tilt the line back to 0° — with non-parallel lines the relationship breaks.'}
        </>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[460px]" role="img" aria-label={`Two lines cut by a transversal at ${theta} degrees. Highlighted angles ${pair[0]} and ${pair[1]} measure ${fmt(a, 0)} and ${fmt(b, 0)} degrees.`}>
        <line x1={top.x - far} y1={top.y} x2={top.x + far} y2={top.y} stroke="rgb(var(--muted))" strokeWidth={1.5} />
        <line x1={bot.x - far * ldir.x} y1={bot.y - far * ldir.y} x2={bot.x + far * ldir.x} y2={bot.y + far * ldir.y} stroke="rgb(var(--muted))" strokeWidth={1.5} />
        <line x1={top.x - dir.x * far} y1={top.y - dir.y * far} x2={top.x + dir.x * far} y2={top.y + dir.y * far} stroke="rgb(var(--accent))" strokeWidth={1.5} />
        {pair.map((n, i) => {
          const [a1, a2] = region(n);
          const P = n <= 4 ? top : bot;
          const color = i === 0 ? 'var(--accent)' : 'var(--teal)';
          return <path key={n} d={arcPath(P.x, P.y, 26, a1, a2)} fill={`rgb(${color} / 0.22)`} stroke={`rgb(${color})`} strokeWidth={1.5} />;
        })}
        {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
          const p = labelPos(n);
          const on = pair.includes(n);
          return (
            <text key={n} x={p.x} y={p.y + 4} textAnchor="middle" fontSize={on ? 12 : 10} fontWeight={on ? 700 : 400} fill={on ? 'rgb(var(--ink))' : 'rgb(var(--faint))'}>
              {on ? `${n}: ${fmt(angleOf[n], 0)}°` : n}
            </text>
          );
        })}
        {parallel && (
          <>
            <path d={`M ${W - 40} ${top.y - 4} l 6 4 -6 4 M ${W - 32} ${top.y - 4} l 6 4 -6 4`} fill="none" stroke="rgb(var(--faint))" />
            <path d={`M ${W - 40} ${lowAnchor.y - 4} l 6 4 -6 4 M ${W - 32} ${lowAnchor.y - 4} l 6 4 -6 4`} fill="none" stroke="rgb(var(--faint))" />
          </>
        )}
      </svg>
    </VizFrame>
  );
}
