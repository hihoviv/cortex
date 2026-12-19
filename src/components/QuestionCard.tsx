import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowRight, CheckCircle2, FlaskConical, Lightbulb, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Confidence, Question, QuestionDiagram } from '../types';
import { conceptById, misconceptionById } from '../data';
import { gradeResponse, type GradeResult } from '../engine/grading';
import { href } from '../lib/router';

export interface AnswerResult {
  response: string;
  grade: GradeResult;
  confidence: Confidence;
  hintsUsed: number;
}

const TYPE_LABEL: Record<Question['type'], string> = {
  mc: 'Multiple choice',
  numeric: 'Numerical response',
  reasoning: 'Conceptual reasoning',
  'error-analysis': 'Worked-example analysis',
};

const CONFIDENCE: { v: Confidence; label: string }[] = [
  { v: 1, label: 'Guessing' },
  { v: 2, label: 'Somewhat sure' },
  { v: 3, label: 'Sure' },
];

interface Props {
  question: Question;
  showConfidence?: boolean;
  allowHints?: boolean;
  deferFeedback?: boolean;
  reason?: string;
  autoFill?: { response: string; confidence: Confidence } | null;
  /** Submit automatically shortly after autoFill is applied (guided demo). */
  autoSubmit?: boolean;
  onAnswered?: (r: AnswerResult) => void;
  onNext?: () => void;
  nextLabel?: string;
  compact?: boolean;
}

export function QuestionCard({ question: q, showConfidence = true, allowHints = true, deferFeedback, reason, autoFill, autoSubmit, onAnswered, onNext, nextLabel = 'Next', compact }: Props) {
  const [response, setResponse] = useState('');
  const [confidence, setConfidence] = useState<Confidence | null>(showConfidence ? null : 2);
  const [hints, setHints] = useState(0);
  const [result, setResult] = useState<AnswerResult | null>(null);

  useEffect(() => {
    setResponse('');
    setConfidence(showConfidence ? null : 2);
    setHints(0);
    setResult(null);
  }, [q.id, showConfidence]);

  useEffect(() => {
    if (autoFill && !result) {
      setResponse(autoFill.response);
      setConfidence(autoFill.confidence);
    }
  }, [autoFill, result]);

  useEffect(() => {
    if (!autoFill || !autoSubmit || result) return;
    const t = setTimeout(() => {
      const grade = gradeResponse(q, autoFill.response);
      const r = { response: autoFill.response, grade, confidence: autoFill.confidence, hintsUsed: 0 };
      setResult(r);
      onAnswered?.(r);
    }, 650);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFill, autoSubmit, result, q]);

  const submit = () => {
    if (!response.trim() || confidence === null || result) return;
    const grade = gradeResponse(q, response);
    const r = { response, grade, confidence, hintsUsed: hints };
    setResult(r);
    onAnswered?.(r);
  };

  const answered = !!result;
  const showFeedback = answered && !deferFeedback;
  const mis = result?.grade.misconceptionId ? misconceptionById[result.grade.misconceptionId] : null;

  return (
    <div className={clsx('card', compact ? 'p-4' : 'p-5 sm:p-6')}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className="chip">{TYPE_LABEL[q.type]}</span>
        <span className="chip">{conceptById[q.conceptId]?.title}</span>
        <span className="chip num" title="Item difficulty">
          {'●'.repeat(q.difficulty)}
          <span className="opacity-30">{'●'.repeat(3 - q.difficulty)}</span>
        </span>
      </div>
      {reason && (
        <p className="text-xs text-muted mb-3 flex gap-1.5">
          <span className="text-accent font-medium shrink-0">Why this question:</span> {reason}
        </p>
      )}
      <p className={clsx('text-ink leading-relaxed', compact ? 'text-sm' : 'text-[15px]')}>{q.prompt}</p>

      {q.diagram && (
        <div className="mt-4">
          <Diagram d={q.diagram} />
        </div>
      )}

      {q.workedSolution && (
        <ol className="mt-4 rounded-lg border border-line bg-raised/50 divide-y divide-line">
          {q.workedSolution.map((s, i) => (
            <li key={i} className="px-3.5 py-2 text-sm text-muted font-mono">
              {s}
            </li>
          ))}
        </ol>
      )}

      <div className="mt-5">
        {q.type === 'numeric' ? (
          <div className="flex items-center gap-2 max-w-xs">
            <input
              className="input num"
              inputMode="decimal"
              value={response}
              onChange={(e) => setResponse(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              disabled={answered}
              placeholder="Your answer"
              aria-label="Numeric answer"
            />
            {q.unit && <span className="text-sm text-muted">{q.unit}</span>}
          </div>
        ) : (
          <div role="radiogroup" aria-label="Answer choices" className="grid gap-2">
            {q.choices!.map((c, i) => {
              const selected = response === c.id;
              const isAnswer = c.id === q.answer;
              const state = showFeedback ? (isAnswer ? 'correct' : selected ? 'wrong' : 'idle') : selected ? 'selected' : 'idle';
              return (
                <button
                  key={c.id}
                  role="radio"
                  aria-checked={selected}
                  disabled={answered}
                  onClick={() => setResponse(c.id)}
                  className={clsx(
                    'text-left rounded-lg border px-3.5 py-2.5 text-sm flex gap-3 items-start transition-colors',
                    state === 'idle' && 'border-line hover:border-faint/50 hover:bg-raised/50',
                    state === 'selected' && 'border-accent bg-accent/10',
                    state === 'correct' && 'border-teal/70 bg-teal/10',
                    state === 'wrong' && 'border-rose/70 bg-rose/10',
                  )}
                >
                  <span className={clsx('num w-5 h-5 shrink-0 rounded grid place-items-center text-2xs font-semibold border', selected ? 'border-accent text-accent' : 'border-line text-faint')}>{String.fromCharCode(65 + i)}</span>
                  <span className="flex-1">
                    <span className="text-ink">{c.text}</span>
                    {showFeedback && (selected || isAnswer) && <span className="block text-xs text-muted mt-1">{c.rationale}</span>}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {allowHints && !answered && q.hints.length > 0 && (
        <div className="mt-4">
          {q.hints.slice(0, hints).map((h, i) => (
            <motion.p key={i} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-sm text-muted flex gap-2 mt-1.5">
              <Lightbulb size={14} className="text-amber shrink-0 mt-0.5" />
              <span>
                <span className="text-2xs text-faint mr-1">Hint {i + 1}</span>
                {h}
              </span>
            </motion.p>
          ))}
          {hints < q.hints.length && (
            <button className="btn-ghost btn-sm mt-2 -ml-2" onClick={() => setHints((h) => h + 1)}>
              <Lightbulb size={13} /> {hints === 0 ? 'Show a hint' : 'Another hint'} <span className="text-faint">({q.hints.length - hints} left)</span>
            </button>
          )}
        </div>
      )}

      {!answered && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line">
          {showConfidence ? (
            <div className="flex items-center gap-2" role="radiogroup" aria-label="How confident are you?">
              <span className="text-xs text-muted">Confidence</span>
              {CONFIDENCE.map((c) => (
                <button
                  key={c.v}
                  role="radio"
                  aria-checked={confidence === c.v}
                  onClick={() => setConfidence(c.v)}
                  className={clsx('h-7 px-2.5 rounded-md border text-xs transition', confidence === c.v ? 'border-accent bg-accent/10 text-ink' : 'border-line text-muted hover:border-faint/50')}
                >
                  {c.label}
                </button>
              ))}
            </div>
          ) : (
            <span />
          )}
          <button className="btn-primary" onClick={submit} disabled={!response.trim() || confidence === null}>
            Check answer
          </button>
        </div>
      )}

      <AnimatePresence>
        {answered && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-5 pt-4 border-t border-line">
            {deferFeedback ? (
              <p className="text-sm text-muted">Answer recorded. Feedback is shown at the end of the session.</p>
            ) : (
              <>
                <div className={clsx('flex items-start gap-2.5', result!.grade.correct ? 'text-teal' : 'text-rose')}>
                  {result!.grade.correct ? <CheckCircle2 size={18} className="shrink-0 mt-0.5" /> : <XCircle size={18} className="shrink-0 mt-0.5" />}
                  <div>
                    <p className="text-sm font-medium">{result!.grade.correct ? 'Correct' : 'Not quite'}</p>
                    {q.type === 'numeric' && <p className="text-sm text-muted mt-0.5">{result!.grade.feedback}</p>}
                  </div>
                </div>
                {!result!.grade.correct && q.type === 'numeric' && result!.grade.feedback !== q.explanation && <p className="text-sm text-muted mt-2">{q.explanation}</p>}
                {q.type !== 'numeric' && <p className="text-sm text-muted mt-2">{q.explanation}</p>}
                {result!.grade.correct && result!.confidence === 1 && <p className="text-xs text-amber mt-2">You marked this as a guess, so it counts for less until it is confirmed.</p>}
                {mis && (
                  <div className="mt-3 rounded-lg border border-rose/30 bg-rose/5 p-3 flex gap-2.5">
                    <AlertTriangle size={15} className="text-rose shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="text-ink">
                        This answer matches a known pattern: <span className="font-medium">{mis.name}</span>
                      </p>
                      <p className="text-xs text-muted mt-1">One answer can be a slip. CORTEX only calls it a pattern if it recurs on different items.</p>
                      <a href={href('lab', { m: mis.id })} className="text-xs text-accent hover:underline inline-flex items-center gap-1 mt-1.5">
                        <FlaskConical size={12} /> Open in Misconception Lab
                      </a>
                    </div>
                  </div>
                )}
              </>
            )}
            {onNext && (
              <div className="flex justify-end mt-4">
                <button className="btn-primary" onClick={onNext} autoFocus>
                  {nextLabel} <ArrowRight size={15} />
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Diagrams ──────────────────────────────────────────────────────────────

export function Diagram({ d }: { d: QuestionDiagram }) {
  if (d.kind === 'parallel') return <ParallelDiagram highlight={d.highlight} label={d.angleLabel} />;
  if (d.kind === 'rect') return <RectDiagram w={d.w} h={d.h} unit={d.unit} />;
  return <TrianglesDiagram labels={d.labels} scale={d.scale} />;
}

function ParallelDiagram({ highlight, label }: { highlight: [number, number]; label?: string }) {
  // Transversal from (110,10) to (190,170); intersections at (130,50) and (170,130).
  const P1 = { x: 130, y: 50 };
  const P2 = { x: 170, y: 130 };
  const offs = [
    { dx: -20, dy: -9 },
    { dx: 14, dy: -9 },
    { dx: -16, dy: 17 },
    { dx: 18, dy: 17 },
  ];
  const labels = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
    const base = n <= 4 ? P1 : P2;
    const o = offs[(n - 1) % 4];
    return { n, x: base.x + o.dx, y: base.y + o.dy };
  });
  return (
    <svg viewBox="0 0 300 180" className="w-full max-w-sm" role="img" aria-label={`Two parallel horizontal lines cut by a transversal. Angles are numbered 1 to 8. Highlighted: angle ${highlight.filter(Boolean).join(' and angle ')}.`}>
      <line x1="10" y1="50" x2="290" y2="50" stroke="rgb(var(--muted))" strokeWidth="1.5" />
      <line x1="10" y1="130" x2="290" y2="130" stroke="rgb(var(--muted))" strokeWidth="1.5" />
      <path d="M262 46 l6 4 -6 4 M270 46 l6 4 -6 4" fill="none" stroke="rgb(var(--faint))" />
      <path d="M262 126 l6 4 -6 4 M270 126 l6 4 -6 4" fill="none" stroke="rgb(var(--faint))" />
      <line x1="110" y1="10" x2="190" y2="170" stroke="rgb(var(--accent))" strokeWidth="1.5" />
      {labels.map((l) => {
        const on = highlight.includes(l.n);
        return (
          <g key={l.n}>
            {on && <circle cx={l.x} cy={l.y - 4} r="9" fill="rgb(var(--accent) / 0.2)" stroke="rgb(var(--accent))" />}
            <text x={l.x} y={l.y} textAnchor="middle" fontSize="11" fill={on ? 'rgb(var(--ink))' : 'rgb(var(--faint))'} fontWeight={on ? 600 : 400}>
              {l.n}
            </text>
          </g>
        );
      })}
      {label && (
        <text x="236" y="30" fontSize="11" fill="rgb(var(--muted))">
          ∠{highlight[0]} = {label}
        </text>
      )}
    </svg>
  );
}

function RectDiagram({ w, h, unit }: { w: number; h: number; unit?: string }) {
  const scale = Math.min(200 / w, 90 / h);
  const W = w * scale;
  const H = h * scale;
  return (
    <svg viewBox={`0 0 ${W + 70} ${H + 40}`} className="w-full max-w-xs" role="img" aria-label={`Rectangle ${w} by ${h} ${unit ?? ''}`}>
      <rect x="20" y="10" width={W} height={H} fill="rgb(var(--accent) / 0.08)" stroke="rgb(var(--accent))" strokeWidth="1.5" rx="2" />
      <text x={20 + W / 2} y={H + 30} textAnchor="middle" fontSize="12" fill="rgb(var(--muted))">
        {w} {unit}
      </text>
      <text x={W + 28} y={10 + H / 2 + 4} fontSize="12" fill="rgb(var(--muted))">
        {h} {unit}
      </text>
    </svg>
  );
}

function TrianglesDiagram({ labels, scale }: { labels?: string[]; scale: number }) {
  const s = 1;
  const k = Math.min(scale, 2.2);
  const small = [
    [20, 110],
    [20 + 60 * s, 110],
    [20, 110 - 45 * s],
  ];
  const big = small.map(([x, y]) => [130 + (x - 20) * k, 110 - (110 - y) * k]);
  const poly = (pts: number[][]) => pts.map((p) => p.join(',')).join(' ');
  return (
    <svg viewBox="0 0 300 120" className="w-full max-w-sm" role="img" aria-label="Two similar triangles; the second is an enlargement of the first.">
      <polygon points={poly(small)} fill="rgb(var(--teal) / 0.1)" stroke="rgb(var(--teal))" strokeWidth="1.5" />
      <polygon points={poly(big)} fill="rgb(var(--accent) / 0.08)" stroke="rgb(var(--accent))" strokeWidth="1.5" />
      {labels && (
        <>
          <text x="22" y="20" fontSize="10" fill="rgb(var(--muted))">{labels[0]}, {labels[1]}</text>
          <text x="140" y="12" fontSize="10" fill="rgb(var(--muted))">{labels[2]}, {labels[3]}</text>
        </>
      )}
    </svg>
  );
}
