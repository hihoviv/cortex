import clsx from 'clsx';
import { motion } from 'framer-motion';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, ChevronRight, CircleHelp, Clock, FlaskConical, Network, Pause, Play, Route as RouteIcon, Stethoscope } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { DiagnosticRecord, Question } from '../types';
import { conceptById, misconceptionById, questionById, subjectById } from '../data';
import { mayaAnswer } from '../data/demo';
import { DIAGNOSTIC_PRESETS, answerDiagnostic, buildReport, createDiagnostic, nextQuestion, type DiagnosticPreset, type DiagnosticState } from '../engine/diagnostic';
import { makeEvidence } from '../engine/grading';
import { QuestionCard, type AnswerResult } from '../components/QuestionCard';
import { Card, DemoLabel, EmptyState, PageHeader, SectionTitle } from '../components/ui';
import { useCortex } from '../store/CortexProvider';
import { href, navigate, useRoute } from '../lib/router';
import { relTime } from '../lib/format';
import { uid } from '../lib/id';

type Phase = { kind: 'home' } | { kind: 'run'; preset: DiagnosticPreset } | { kind: 'result'; recordId: string };

const VERDICT_STYLE = {
  secure: { label: 'Secure', cls: 'text-teal bg-teal/10' },
  shaky: { label: 'Shaky', cls: 'text-amber bg-amber/10' },
  gap: { label: 'Gap', cls: 'text-rose bg-rose/10' },
};

export function Diagnostics() {
  const { ws } = useCortex();
  const route = useRoute();
  const presetParam = route.params.get('preset');
  const viewParam = route.params.get('view');
  const autoStart = route.params.get('autoplay') === '1' && ws.kind === 'demo';
  const tourPreset = autoStart ? DIAGNOSTIC_PRESETS.find((p) => p.id === presetParam) : undefined;
  // The guided demo links here with ?preset=…&autoplay=1: open that check straight away.
  const [phase, setPhase] = useState<Phase>(() => (tourPreset ? { kind: 'run', preset: tourPreset } : { kind: 'home' }));

  useEffect(() => {
    if (tourPreset && !viewParam) setPhase((ph) => (ph.kind === 'run' ? ph : { kind: 'run', preset: tourPreset }));
  }, [tourPreset, viewParam]);

  useEffect(() => {
    if (viewParam && ws.diagnostics.some((d) => d.id === viewParam)) setPhase({ kind: 'result', recordId: viewParam });
    else if (!viewParam && !tourPreset) setPhase({ kind: 'home' });
  }, [viewParam, ws.diagnostics, tourPreset]);

  if (phase.kind === 'run') {
    return <Runner preset={phase.preset} autoplayAvailable={ws.kind === 'demo'} onDone={(id) => navigate('diagnostics', { view: id })} onCancel={() => setPhase({ kind: 'home' })} />;
  }
  if (phase.kind === 'result') {
    const record = ws.diagnostics.find((d) => d.id === phase.recordId);
    if (record) return <Results record={record} />;
  }
  return <Home highlight={presetParam} onStart={(p) => setPhase({ kind: 'run', preset: p })} />;
}

// ── Home ──────────────────────────────────────────────────────────────────

function Home({ onStart, highlight }: { onStart: (p: DiagnosticPreset) => void; highlight: string | null }) {
  const { ws } = useCortex();
  const presets = DIAGNOSTIC_PRESETS.filter((p) => ws.profile.subjects.includes(p.subject));
  const ordered = highlight ? [...presets].sort((a, b) => (a.id === highlight ? -1 : b.id === highlight ? 1 : 0)) : presets;
  return (
    <div className="max-w-6xl mx-auto p-6 lg:p-8">
      <PageHeader
        title="Diagnostics"
        description="Short adaptive checks (6–10 items). CORTEX starts at the target concept and drills into prerequisites only where it finds trouble, so you see why something is hard — not just a score."
      />
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 grid sm:grid-cols-2 gap-3 content-start">
          {ordered.map((p) => (
            <Card key={p.id} className={clsx('p-5 flex flex-col', highlight === p.id && '!border-accent/70 ring-2 ring-accent/15')}>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full" style={{ background: subjectById[p.subject].color }} />
                <span className="label">{subjectById[p.subject].title}</span>
                {highlight === p.id && <span className="chip !h-5 !text-[10px] !text-accent !border-accent/40 ml-auto">Recommended</span>}
              </div>
              <h3 className="text-sm font-semibold mt-2">{p.title}</h3>
              <p className="text-xs text-muted mt-1 leading-relaxed flex-1">{p.description}</p>
              <div className="flex items-center justify-between mt-4">
                <span className="text-2xs text-faint flex items-center gap-1">
                  <Clock size={11} /> ~6 min · up to 10 items
                </span>
                <button className={highlight === p.id ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'} onClick={() => onStart(p)}>
                  Start <ArrowRight size={13} />
                </button>
              </div>
            </Card>
          ))}
          {ordered.length === 0 && (
            <Card className="sm:col-span-2">
              <EmptyState icon={<Stethoscope size={18} />} title="No diagnostics for your subjects" body="Add a subject in Settings to see its diagnostics." action={<a className="btn-secondary btn-sm" href={href('settings')}>Open settings</a>} />
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <SectionTitle title="How a diagnostic decides" />
            <ol className="space-y-3 text-xs text-muted leading-relaxed">
              {[
                ['Start at the target', 'The first item checks the concept you care about.'],
                ['Miss → look underneath', 'A wrong answer queues each direct prerequisite.'],
                ['Pattern → test it again', 'An answer that matches a known misconception triggers a second item that offers the same trap.'],
                ['Guess → confirm', 'A correct guess gets one more item before it counts.'],
              ].map(([t, b], i) => (
                <li key={t} className="flex gap-3">
                  <span className="num w-5 h-5 rounded bg-raised border border-line grid place-items-center text-2xs text-ink shrink-0">{i + 1}</span>
                  <span>
                    <span className="text-ink font-medium">{t}.</span> {b}
                  </span>
                </li>
              ))}
            </ol>
          </Card>

          <Card className="p-5">
            <SectionTitle title="Past diagnostics" hint={ws.kind === 'demo' ? <DemoLabel /> : undefined} />
            {ws.diagnostics.length === 0 ? (
              <p className="text-xs text-muted">None yet. Results appear here with a full explanation of how each conclusion was reached.</p>
            ) : (
              <ul className="space-y-1 -mx-2">
                {[...ws.diagnostics].reverse().map((d) => {
                  const correct = d.responses.filter((r) => r.correct).length;
                  return (
                    <li key={d.id}>
                      <a href={href('diagnostics', { view: d.id })} className="flex items-center gap-3 px-2 py-2 rounded-md hover:bg-raised">
                        <span className="w-1.5 h-1.5 rounded-full" style={{ background: subjectById[d.subject].color }} />
                        <span className="flex-1 min-w-0">
                          <span className="block text-[13px] truncate">{d.focusConcepts.map((c) => conceptById[c]?.title).join(' · ')}</span>
                          <span className="block text-2xs text-faint">{relTime(d.finishedAt)}</span>
                        </span>
                        <span className="num text-xs text-muted">
                          {correct}/{d.responses.length}
                        </span>
                        <ChevronRight size={14} className="text-faint" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

// ── Runner ────────────────────────────────────────────────────────────────

function Runner({ preset, autoplayAvailable, onDone, onCancel }: { preset: DiagnosticPreset; autoplayAvailable: boolean; onDone: (id: string) => void; onCancel: () => void }) {
  const { dispatch } = useCortex();
  const sessionId = useRef(uid('s'));
  const startedAt = useRef(Date.now());
  const [state, setState] = useState<DiagnosticState>(() => createDiagnostic(preset.subject, preset.focus));
  const [current, setCurrent] = useState<{ question: Question; reason: string } | null>(null);
  const [answered, setAnswered] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const [reflecting, setReflecting] = useState(false);
  const [reflection, setReflection] = useState('');
  const [checks, setChecks] = useState<string[]>([]);

  useEffect(() => {
    const n = nextQuestion(state);
    if (n) {
      setCurrent({ question: n.question, reason: n.reason });
      setState(n.state);
    } else setReflecting(true);
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const advance = () => {
    const n = nextQuestion(state);
    setAnswered(false);
    if (n) {
      setCurrent({ question: n.question, reason: n.reason });
      setState(n.state);
    } else {
      setCurrent(null);
      setReflecting(true);
    }
  };

  // Autoplay advances on its own after feedback is visible.
  useEffect(() => {
    if (!autoplay || !answered) return;
    const t = setTimeout(advance, 1300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoplay, answered]);

  const onAnswered = (r: AnswerResult) => {
    if (!current) return;
    const res = answerDiagnostic(state, current.question, r.response, r.confidence, current.reason);
    setState(res.state);
    setAnswered(true);
    dispatch({ type: 'ADD_EVIDENCE', evidence: [makeEvidence(current.question, r.response, r.grade, { confidence: r.confidence, hintsUsed: r.hintsUsed, source: 'diagnostic', ts: Date.now(), sessionId: sessionId.current })] });
  };

  const finish = (skipReflection = false) => {
    const record: DiagnosticRecord = {
      id: uid('dg'),
      startedAt: startedAt.current,
      finishedAt: Date.now(),
      subject: preset.subject,
      focusConcepts: preset.focus,
      responses: state.responses,
      reflection: skipReflection || (!reflection.trim() && !checks.length) ? undefined : { prompt: reflectionPrompt, text: reflection.trim(), checklist: checks },
    };
    dispatch({ type: 'ADD_DIAGNOSTIC', record });
    dispatch({
      type: 'ADD_SESSION',
      session: {
        id: sessionId.current,
        kind: 'diagnostic',
        label: `Diagnostic · ${preset.title}`,
        startedAt: startedAt.current,
        endedAt: Date.now(),
        conceptIds: [...new Set(state.responses.map((r) => questionById[r.questionId].conceptId))],
        questions: state.responses.length,
        correct: state.responses.filter((r) => r.correct).length,
      },
    });
    onDone(record.id);
  };

  const focusTitle = conceptById[preset.focus[0]].title;
  const reflectionPrompt = `In your own words: what is the key idea behind ${focusTitle}, and which part felt least certain?`;
  const checklist = [
    `I can explain ${focusTitle} without looking at notes`,
    'I can say why at least one wrong answer was tempting',
    'I know which prerequisite I should review first',
  ];

  // Autoplay finishes the reflection step for the demo.
  useEffect(() => {
    if (autoplay && reflecting) {
      const t = setTimeout(() => {
        setReflection('I think I scale things by adding the same amount to both sides. I am not sure when to multiply instead.');
        setChecks([checklist[1]]);
      }, 400);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoplay, reflecting]);

  const progress = state.asked.length / state.maxQuestions;
  const qid = current?.question.id;
  const autoFill = useMemo(() => (autoplay && qid && !answered ? mayaAnswer(qid) : null), [autoplay, qid, answered]);

  return (
    <div className="max-w-3xl mx-auto p-6 lg:p-8">
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <button className="btn-ghost btn-sm" onClick={onCancel}>
          <ArrowLeft size={14} /> Exit
        </button>
        <div className="flex-1 min-w-[10rem]">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-ink font-medium">{preset.title}</span>
            <span className="num text-muted">
              {reflecting ? 'Reflection' : `Item ${Math.min(state.maxQuestions, state.asked.length + (answered ? 0 : 1))} of up to ${state.maxQuestions}`}
            </span>
          </div>
          <div className="h-1 rounded-full bg-raised overflow-hidden">
            <motion.div className="h-full bg-accent" animate={{ width: `${reflecting ? 100 : progress * 100}%` }} />
          </div>
        </div>
        {autoplayAvailable && !reflecting && (
          <button className={clsx('btn-sm', autoplay ? 'btn-secondary' : 'btn-primary')} onClick={() => setAutoplay((a) => !a)}>
            {autoplay ? <Pause size={13} /> : <Play size={13} />} {autoplay ? 'Pause' : 'Auto-play Maya’s answers'}
          </button>
        )}
      </div>

      {!reflecting && current && (
        <motion.div key={current.question.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <QuestionCard question={current.question} reason={current.reason} allowHints={false} autoFill={autoFill} autoSubmit={autoplay} onAnswered={onAnswered} onNext={autoplay ? undefined : advance} nextLabel="Next item" />
          <p className="text-2xs text-faint mt-3 flex items-center gap-1.5">
            <CircleHelp size={12} /> Hints are off during diagnostics so the result reflects what you know now. Your confidence rating changes how much each answer counts.
          </p>
        </motion.div>
      )}

      {reflecting && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="p-6">
            <span className="chip">Explanation-based reflection</span>
            <h2 className="text-base font-semibold mt-3">{reflectionPrompt}</h2>
            <p className="text-xs text-muted mt-1">
              CORTEX does not grade this text — it is saved with your results so you (or a teacher) can compare it with the evidence. The self-check below is also yours, not a score.
            </p>
            <textarea className="input !h-32 py-2 mt-4 resize-y" value={reflection} onChange={(e) => setReflection(e.target.value)} placeholder="Write a few sentences…" aria-label="Reflection" />
            <div className="mt-4 space-y-2">
              {checklist.map((c) => (
                <label key={c} className="flex items-center gap-2.5 text-sm text-muted cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 accent-[rgb(var(--accent))]" checked={checks.includes(c)} onChange={(e) => setChecks(e.target.checked ? [...checks, c] : checks.filter((x) => x !== c))} />
                  {c}
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button className="btn-ghost" onClick={() => finish(true)}>
                Skip reflection
              </button>
              <button className="btn-primary" onClick={() => finish(false)}>
                See results <ArrowRight size={15} />
              </button>
            </div>
          </Card>
        </motion.div>
      )}
    </div>
  );
}

// ── Results ───────────────────────────────────────────────────────────────

function Results({ record }: { record: DiagnosticRecord }) {
  const { ws } = useCortex();
  const report = useMemo(() => buildReport(record.responses), [record]);
  const correct = record.responses.filter((r) => r.correct).length;

  return (
    <div className="max-w-6xl mx-auto p-6 lg:p-8">
      <a href={href('diagnostics')} className="btn-ghost btn-sm -ml-2 mb-3">
        <ArrowLeft size={14} /> All diagnostics
      </a>
      <PageHeader
        title={`Results · ${record.focusConcepts.map((c) => conceptById[c].title).join(' & ')}`}
        description={`${relTime(record.finishedAt)} · ${correct} of ${record.responses.length} correct. These are tentative observations from a short set of items, not a grade.`}
        actions={
          <>
            {ws.kind === 'demo' && <DemoLabel />}
            <a className="btn-secondary btn-sm" href={href('map', { concept: record.focusConcepts[0], trace: '1' })}>
              <Network size={14} /> View on map
            </a>
            <a className="btn-primary btn-sm" href={href('path', { regenerate: '1' })}>
              <RouteIcon size={14} /> Update learning path
            </a>
          </>
        }
      />

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-5">
            <SectionTitle title="What CORTEX concluded" />
            <ul className="space-y-2">
              {report.summary.map((s, i) => (
                <li key={i} className="text-sm text-ink/90 flex gap-2.5">
                  <Check size={15} className="text-accent shrink-0 mt-0.5" /> {s}
                </li>
              ))}
            </ul>
          </Card>

          {report.rootCauses.length > 0 && (
            <Card className="p-5">
              <SectionTitle title="Root-cause analysis" hint="Following missed concepts down the prerequisite graph." />
              <div className="space-y-4">
                {report.rootCauses.map((rc) => (
                  <div key={rc.chain.join()} className="rounded-lg border border-line bg-raised/40 p-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {rc.chain.map((c, i) => (
                        <span key={c} className="flex items-center gap-1.5">
                          <a href={href('map', { concept: c })} className={clsx('h-7 px-2.5 rounded-md text-xs font-medium grid place-items-center border', i === rc.chain.length - 1 ? 'border-rose/50 bg-rose/10 text-rose' : 'border-line bg-surface text-ink')}>
                            {conceptById[c].title}
                          </a>
                          {i < rc.chain.length - 1 && <span className="text-faint text-xs">needs</span>}
                        </span>
                      ))}
                    </div>
                    <p className="text-sm text-muted mt-3 leading-relaxed">{rc.explanation}</p>
                    <a href={href('studio', { concept: rc.conceptId })} className="text-xs text-accent hover:underline inline-flex items-center gap-1 mt-2">
                      Start a lesson on {conceptById[rc.conceptId].title} <ArrowRight size={12} />
                    </a>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card className="p-5">
            <SectionTitle title="How each conclusion was reached" hint="Every item, why it was asked, and what it showed." />
            <ol className="relative border-l border-line ml-2 space-y-5">
              {record.responses.map((r, i) => {
                const q = questionById[r.questionId];
                const mis = r.misconceptionId ? misconceptionById[r.misconceptionId] : null;
                const answerText = q.type === 'numeric' ? r.response : q.choices?.find((c) => c.id === r.response)?.text;
                return (
                  <li key={i} className="pl-5 relative">
                    <span className={clsx('absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-surface', r.correct ? 'bg-teal' : 'bg-rose')} />
                    <div className="flex flex-wrap items-center gap-2 text-2xs text-faint">
                      <span className="num">Item {i + 1}</span>·<span>{conceptById[q.conceptId].title}</span>·<span>confidence: {['', 'guessing', 'somewhat sure', 'sure'][r.confidence]}</span>
                    </div>
                    <p className="text-xs text-muted mt-1 italic">{r.reason}</p>
                    <p className="text-sm text-ink mt-1.5">{q.prompt}</p>
                    <p className={clsx('text-xs mt-1', r.correct ? 'text-teal' : 'text-rose')}>
                      {r.correct ? 'Correct' : 'Incorrect'} — answered “{answerText}”
                    </p>
                    {mis && (
                      <a href={href('lab', { m: mis.id })} className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-rose hover:underline">
                        <AlertTriangle size={12} /> Matches “{mis.name}”
                      </a>
                    )}
                  </li>
                );
              })}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <SectionTitle title="Concept verdicts" />
            <ul className="space-y-2.5">
              {report.concepts.map((c) => (
                <li key={c.conceptId} className="flex items-center gap-2">
                  <a href={href('map', { concept: c.conceptId })} className="flex-1 text-[13px] hover:text-accent truncate">
                    {conceptById[c.conceptId].title}
                  </a>
                  <span className="num text-2xs text-faint">
                    {c.correct}/{c.asked}
                  </span>
                  <span className={clsx('text-2xs font-medium rounded px-1.5 h-5 grid place-items-center', VERDICT_STYLE[c.verdict].cls)}>{VERDICT_STYLE[c.verdict].label}</span>
                </li>
              ))}
            </ul>
            <p className="text-2xs text-faint mt-4 leading-relaxed">Secure = all correct and confident. Shaky = at least half correct, or correct but unsure. Gap = mostly incorrect.</p>
          </Card>

          <Card className="p-5">
            <SectionTitle title="Misconceptions" icon={<FlaskConical size={14} className="text-rose" />} />
            {report.misconceptions.length === 0 ? (
              <p className="text-xs text-muted">No answers matched a known misconception pattern.</p>
            ) : (
              <ul className="space-y-3">
                {report.misconceptions.map((m) => (
                  <li key={m.misconceptionId}>
                    <a href={href('lab', { m: m.misconceptionId })} className="block rounded-lg border border-line p-3 hover:border-faint/50">
                      <div className="text-[13px] font-medium">{misconceptionById[m.misconceptionId].name}</div>
                      <div className={clsx('text-2xs mt-1', m.status === 'repeated' ? 'text-rose' : 'text-amber')}>
                        {m.status === 'repeated' ? `Repeated on ${m.count} items` : 'Seen once — could be a slip'}
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <SectionTitle title="Confidence vs. accuracy" />
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-raised/60 p-3">
                <div className="num text-xl font-semibold text-rose">{report.calibration.confidentWrong}</div>
                <div className="text-2xs text-muted mt-0.5">wrong but “sure”</div>
              </div>
              <div className="rounded-lg bg-raised/60 p-3">
                <div className="num text-xl font-semibold text-amber">{report.calibration.unsureRight}</div>
                <div className="text-2xs text-muted mt-0.5">right but “guessing”</div>
              </div>
            </div>
            <p className="text-2xs text-faint mt-3 leading-relaxed">Confident errors are weighted more heavily: they usually signal a stable misunderstanding rather than a careless mistake.</p>
          </Card>

          {record.reflection && (
            <Card className="p-5">
              <SectionTitle title="Your reflection" />
              <p className="text-xs text-faint">{record.reflection.prompt}</p>
              {record.reflection.text && <p className="text-sm text-ink/90 mt-2 leading-relaxed whitespace-pre-wrap">“{record.reflection.text}”</p>}
              {record.reflection.checklist.length > 0 && (
                <ul className="mt-3 space-y-1">
                  {record.reflection.checklist.map((c) => (
                    <li key={c} className="text-xs text-muted flex gap-1.5">
                      <Check size={12} className="text-teal mt-0.5" /> {c}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
