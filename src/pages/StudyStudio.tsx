import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronRight, FileText, Layers, Lightbulb, Plus, RotateCcw, Search, Sparkles, Trash2, Wand2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Concept, Note, Question } from '../types';
import { conceptById, concepts, misconceptions, questionsByConcept, subjects } from '../data';
import { makeEvidence } from '../engine/grading';
import { baseDifficulty, reviewFlashcard } from '../engine/practice';
import { QuestionCard, type AnswerResult } from '../components/QuestionCard';
import { Card, EmptyState, MasteryBar, Modal, StatusBadge, StatusDot, Tabs } from '../components/ui';
import { Visualization, VIZ } from '../components/viz';
import { useCortex } from '../store/CortexProvider';
import { href, navigate, useRoute } from '../lib/router';
import { pct, relTime } from '../lib/format';
import { uid } from '../lib/id';

type Tab = 'lesson' | 'flashcards' | 'notes';

export function StudyStudio() {
  const route = useRoute();
  const { ws, derived } = useCortex();
  const tab = (route.params.get('tab') as Tab) || 'lesson';
  const conceptParam = route.params.get('concept');
  // Default to the first concept in the learning path, else the weakest started concept.
  const fallback = useMemo(() => {
    const fromPath = ws.path?.items.find((i) => i.status !== 'done')?.conceptId;
    if (fromPath) return fromPath;
    const inScope = concepts.filter((c) => ws.profile.subjects.includes(c.subject));
    return [...inScope].sort((a, b) => derived.mastery[a.id].p - derived.mastery[b.id].p)[0]?.id ?? concepts[0].id;
  }, [ws.path, ws.profile.subjects, derived.mastery]);
  const conceptId = conceptParam && conceptById[conceptParam] ? conceptParam : fallback;
  const [q, setQ] = useState('');
  const setTab = (t: Tab) => navigate('studio', { concept: conceptId, tab: t === 'lesson' ? undefined : t });

  return (
    <div className="h-full flex">
      <aside className="w-64 shrink-0 border-r border-line bg-surface hidden md:flex flex-col">
        <div className="p-3 border-b border-line">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
            <input className="input !h-8 pl-8" placeholder="Filter concepts" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter concepts" />
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto py-2" aria-label="Concepts">
          {subjects
            .filter((s) => ws.profile.subjects.includes(s.id))
            .map((s) => (
              <div key={s.id} className="mb-2">
                <div className="label px-4 py-1.5">{s.title}</div>
                {concepts
                  .filter((c) => c.subject === s.id && c.title.toLowerCase().includes(q.toLowerCase()))
                  .map((c) => {
                    const done = ws.lessons[c.id]?.completedAt;
                    return (
                      <a
                        key={c.id}
                        href={href('studio', { concept: c.id, tab: tab === 'lesson' ? undefined : tab })}
                        className={clsx('flex items-center gap-2 px-4 h-8 text-[13px]', c.id === conceptId ? 'bg-raised text-ink font-medium' : 'text-muted hover:text-ink hover:bg-raised/50')}
                        aria-current={c.id === conceptId ? 'page' : undefined}
                      >
                        <StatusDot status={derived.mastery[c.id].status} size={7} />
                        <span className="flex-1 truncate">{c.title}</span>
                        {done && <Check size={12} className="text-teal" />}
                      </a>
                    );
                  })}
              </div>
            ))}
        </nav>
      </aside>

      <div className="flex-1 min-w-0 overflow-y-auto page-scroll">
        <div className="max-w-4xl mx-auto p-6 lg:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="min-w-0">
              <div className="label">Study Studio</div>
              <h1 className="text-xl font-semibold tracking-tight mt-1">{conceptById[conceptId].title}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-3 min-w-0">
              <select className="input !h-8 !w-auto max-w-full md:hidden" value={conceptId} onChange={(e) => navigate('studio', { concept: e.target.value })} aria-label="Choose concept">
                {concepts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
              <Tabs<Tab>
                value={tab}
                onChange={setTab}
                tabs={[
                  { id: 'lesson', label: <span className="flex items-center gap-1.5"><Layers size={13} /> Lesson</span> },
                  { id: 'flashcards', label: <span className="flex items-center gap-1.5"><Sparkles size={13} /> Flashcards</span> },
                  { id: 'notes', label: <span className="flex items-center gap-1.5"><FileText size={13} /> Notes</span> },
                ]}
              />
            </div>
          </div>
          {tab === 'lesson' && <Lesson key={conceptId} concept={conceptById[conceptId]} />}
          {tab === 'flashcards' && <Flashcards conceptId={conceptId} />}
          {tab === 'notes' && <Notes conceptId={conceptId} />}
        </div>
      </div>
    </div>
  );
}

// ── Lesson ────────────────────────────────────────────────────────────────

function Lesson({ concept: c }: { concept: Concept }) {
  const { ws, derived, dispatch } = useCortex();
  const rec = derived.mastery[c.id];
  const steps = ['Concept', 'Worked example', ...(c.visualization ? ['Explore'] : []), 'Check', 'Explain it', 'Wrap up'];
  const [step, setStep] = useState(0);
  const [revealed, setRevealed] = useState(1);
  const [checkIdx, setCheckIdx] = useState(0);
  const [checkResults, setCheckResults] = useState<AnswerResult[]>([]);
  const [explanation, setExplanation] = useState('');
  const [selfCheck, setSelfCheck] = useState<string[]>([]);
  const [startP] = useState(rec.p);
  const [fill, setFill] = useState<{ response: string; confidence: 1 | 2 | 3 } | null>(null);
  const sessionId = useMemo(() => uid('s'), []);
  const startedAt = useMemo(() => Date.now(), []);

  const checks: Question[] = useMemo(() => {
    const pool = [...(questionsByConcept[c.id] ?? [])];
    const target = baseDifficulty(rec.p);
    pool.sort((a, b) => Math.abs(a.difficulty - target) - Math.abs(b.difficulty - target) || a.difficulty - b.difficulty);
    return pool.slice(0, 2);
    // fixed for the lesson session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.id]);

  const stepName = steps[step];
  const go = (i: number) => {
    setStep(i);
    dispatch({ type: 'LESSON_PROGRESS', conceptId: c.id, stepsDone: i });
  };

  const onAnswered = (r: AnswerResult) => {
    const q = checks[checkIdx];
    setCheckResults((x) => [...x, r]);
    dispatch({ type: 'ADD_EVIDENCE', evidence: [makeEvidence(q, r.response, r.grade, { confidence: r.confidence, hintsUsed: r.hintsUsed, source: 'lesson', ts: Date.now(), sessionId })] });
  };

  const complete = () => {
    dispatch({ type: 'LESSON_PROGRESS', conceptId: c.id, stepsDone: steps.length, completed: true });
    dispatch({
      type: 'ADD_SESSION',
      session: { id: sessionId, kind: 'lesson', label: `Lesson · ${c.title}`, startedAt, endedAt: Date.now(), conceptIds: [c.id], questions: checkResults.length, correct: checkResults.filter((r) => r.grade.correct).length },
    });
    if (ws.path) {
      const items = ws.path.items.map((i) => (i.conceptId === c.id && i.status !== 'done' && (i.kind === 'lesson' || i.kind === 'misconception' || i.kind === 'review') ? { ...i, status: 'done' as const } : i));
      dispatch({ type: 'SET_PATH_ITEMS', items });
    }
    if (explanation.trim()) {
      const now = Date.now();
      dispatch({ type: 'UPSERT_NOTE', note: { id: uid('n'), conceptId: c.id, title: `My explanation: ${c.title}`, body: explanation.trim(), createdAt: now, updatedAt: now } });
    }
  };

  const nextConcept = concepts.find((x) => x.prerequisites.includes(c.id) && ws.profile.subjects.includes(x.subject));
  const examplePrompt = c.workedExample;
  const relatedMis = misconceptions.filter((m) => m.conceptId === c.id);
  const done = !!ws.lessons[c.id]?.completedAt;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1 mb-6" role="tablist" aria-label="Lesson steps">
        {steps.map((s, i) => (
          <button key={s} role="tab" aria-selected={step === i} onClick={() => go(i)} className={clsx('flex items-center gap-2 h-8 px-3 rounded-md text-xs whitespace-nowrap transition', step === i ? 'bg-raised text-ink font-medium border border-line' : 'text-muted hover:text-ink')}>
            <span className={clsx('num w-4 h-4 rounded-full grid place-items-center text-[10px]', i < step ? 'bg-teal text-white' : step === i ? 'bg-accent text-white' : 'bg-raised border border-line')}>{i < step ? <Check size={10} /> : i + 1}</span>
            {s}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={stepName} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
          {stepName === 'Concept' && (
            <div className="grid lg:grid-cols-3 gap-6">
              <Card className="p-6 lg:col-span-2">
                <p className="text-[15px] text-ink leading-relaxed">{c.summary}</p>
                <div className="prose-cx mt-4">
                  {c.explanation.split('\n\n').map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </Card>
              <div className="space-y-4">
                <Card className="p-5">
                  <h3 className="label mb-3">Key ideas</h3>
                  <ul className="space-y-2">
                    {c.keyIdeas.map((k) => (
                      <li key={k} className="text-sm text-ink/90 flex gap-2">
                        <span className="w-1 h-1 rounded-full bg-accent mt-2 shrink-0" />
                        {k}
                      </li>
                    ))}
                  </ul>
                </Card>
                <Card className="p-5">
                  <h3 className="label mb-2">Your estimate</h3>
                  <div className="flex items-center justify-between mb-1.5">
                    <StatusBadge status={rec.status} />
                    <span className="num text-sm font-semibold">{rec.evidenceCount ? pct(rec.p) : '—'}</span>
                  </div>
                  <MasteryBar value={rec.p} lower={rec.lower} status={rec.status} />
                  {c.prerequisites.length > 0 && (
                    <p className="text-2xs text-faint mt-3">
                      Builds on:{' '}
                      {c.prerequisites.map((p, i) => (
                        <span key={p}>
                          <a className="text-accent hover:underline" href={href('studio', { concept: p })}>{conceptById[p].title}</a>
                          {i < c.prerequisites.length - 1 ? ', ' : ''}
                        </span>
                      ))}
                    </p>
                  )}
                </Card>
              </div>
            </div>
          )}

          {stepName === 'Worked example' && (
            <Card className="p-6">
              <span className="chip">Worked example</span>
              <p className="text-[15px] text-ink mt-3 leading-relaxed">{examplePrompt.problem}</p>
              <ol className="mt-5 space-y-2">
                {examplePrompt.steps.slice(0, revealed).map((s, i) => (
                  <motion.li key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="flex gap-3 text-sm text-ink/90">
                    <span className="num w-6 h-6 shrink-0 rounded-md bg-raised border border-line grid place-items-center text-2xs">{i + 1}</span>
                    <span className="pt-0.5 leading-relaxed">{s}</span>
                  </motion.li>
                ))}
              </ol>
              {revealed < examplePrompt.steps.length ? (
                <div className="mt-5 flex items-center gap-3">
                  <button className="btn-secondary btn-sm" onClick={() => setRevealed((r) => r + 1)}>
                    <Lightbulb size={13} /> Show next step
                  </button>
                  <span className="text-2xs text-faint">Try predicting the next step before revealing it.</span>
                </div>
              ) : (
                <div className="mt-5 rounded-lg border border-teal/40 bg-teal/5 px-4 py-3 text-sm">
                  <span className="text-teal font-medium">Answer: </span>
                  {examplePrompt.answer}
                </div>
              )}
            </Card>
          )}

          {stepName === 'Explore' && c.visualization && (
            <Card className="p-5">
              <h3 className="text-sm font-semibold">{VIZ[c.visualization].title}</h3>
              <p className="text-xs text-muted mt-0.5 mb-4">{VIZ[c.visualization].description}</p>
              <Visualization id={c.visualization} />
            </Card>
          )}

          {stepName === 'Check' && (
            <div className="space-y-4">
              {checkIdx < checks.length ? (
                <>
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted">
                      Check {checkIdx + 1} of {checks.length}. Hints are progressive — each one gives a little more. Hints reduce how much a correct answer counts, but never block you.
                    </p>
                    {ws.kind === 'demo' && checkResults.length === checkIdx && (
                      <button className="btn-secondary btn-sm" onClick={() => setFill({ response: String(checks[checkIdx].answer), confidence: 2 })}>
                        <Wand2 size={13} /> Fill Maya’s answer
                      </button>
                    )}
                  </div>
                  <QuestionCard
                    key={checks[checkIdx].id}
                    question={checks[checkIdx]}
                    autoFill={fill}
                    onAnswered={onAnswered}
                    onNext={() => {
                      setFill(null);
                      if (checkIdx + 1 < checks.length) setCheckIdx((i) => i + 1);
                      else go(step + 1);
                    }}
                    nextLabel={checkIdx + 1 < checks.length ? 'Next check' : 'Continue'}
                  />
                </>
              ) : (
                <Card className="p-6">
                  <p className="text-sm">Checks complete: {checkResults.filter((r) => r.grade.correct).length} of {checks.length} correct.</p>
                </Card>
              )}
            </div>
          )}

          {stepName === 'Explain it' && (
            <Card className="p-6">
              <span className="chip">Explanation mode</span>
              <h2 className="text-base font-semibold mt-3">Explain {c.title.toLowerCase()} as if teaching a friend who missed class.</h2>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                CORTEX does not read or grade free text. Instead, use the checklist to assess your own explanation honestly — research on self-explanation suggests the act of explaining is where the learning happens.
              </p>
              <textarea className="input !h-40 py-2 mt-4 resize-y leading-relaxed" value={explanation} onChange={(e) => setExplanation(e.target.value)} placeholder="Start with the big idea, then give an example…" aria-label="Your explanation" />
              <div className="mt-4">
                <h3 className="label mb-2">Self-assessment — did your explanation…</h3>
                <div className="space-y-2">
                  {[...c.keyIdeas.map((k) => `cover: “${k}”`), 'include a concrete example', relatedMis[0] ? `warn about the trap: ${relatedMis[0].name.toLowerCase()}` : 'say when the idea does not apply'].map((item) => (
                    <label key={item} className="flex items-start gap-2.5 text-sm text-muted cursor-pointer">
                      <input type="checkbox" className="w-4 h-4 mt-0.5 accent-[rgb(var(--accent))]" checked={selfCheck.includes(item)} onChange={(e) => setSelfCheck(e.target.checked ? [...selfCheck, item] : selfCheck.filter((x) => x !== item))} />
                      {item}
                    </label>
                  ))}
                </div>
                <p className="text-2xs text-faint mt-3">
                  {selfCheck.length} of {c.keyIdeas.length + 2} checked. Unchecked items are good targets for a second try. Your explanation is saved to Notes when you finish.
                </p>
              </div>
            </Card>
          )}

          {stepName === 'Wrap up' && (
            <Card className="p-6">
              {done ? (
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="text-teal shrink-0" size={20} />
                  <div>
                    <h2 className="text-base font-semibold">Lesson complete</h2>
                    <p className="text-sm text-muted mt-1">
                      Estimate for {c.title}: {pct(startP)} → <span className="text-ink font-medium">{pct(derived.mastery[c.id].p)}</span>. Mastery needs consistent evidence over time, so expect to revisit this in practice.
                    </p>
                    <div className="flex flex-wrap gap-2 mt-4">
                      <a className="btn-primary btn-sm" href={href('practice', { mode: 'targeted', concept: c.id })}>
                        Practice {c.title}
                      </a>
                      <a className="btn-secondary btn-sm" href={href('path')}>
                        Back to learning path
                      </a>
                      {nextConcept && (
                        <a className="btn-ghost btn-sm" href={href('studio', { concept: nextConcept.id })}>
                          Next: {nextConcept.title} <ChevronRight size={13} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <h2 className="text-base font-semibold">Ready to finish?</h2>
                  <ul className="text-sm text-muted mt-3 space-y-1.5">
                    <li>• Checks answered: {checkResults.length} of {checks.length}</li>
                    <li>• Explanation written: {explanation.trim() ? 'yes (will be saved to Notes)' : 'no'}</li>
                    <li>• Self-assessment items checked: {selfCheck.length}</li>
                  </ul>
                  <button className="btn-primary mt-5" onClick={complete}>
                    <Check size={15} /> Mark lesson complete
                  </button>
                </div>
              )}
            </Card>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="flex justify-between mt-6">
        <button className="btn-ghost" onClick={() => go(step - 1)} disabled={step === 0}>
          <ArrowLeft size={15} /> Previous
        </button>
        {step < steps.length - 1 && (
          <button className="btn-secondary" onClick={() => go(step + 1)}>
            {stepName === 'Check' && checkResults.length < checks.length ? 'Skip checks' : 'Next'} <ArrowRight size={15} />
          </button>
        )}
      </div>
    </div>
  );
}

// ── Flashcards ────────────────────────────────────────────────────────────

interface Flashcard {
  id: string;
  conceptId: string;
  front: string;
  back: string;
}

export function buildCards(c: Concept): Flashcard[] {
  const cards: Flashcard[] = [
    { id: `${c.id}:summary`, conceptId: c.id, front: `In one sentence, what is “${c.title}” about?`, back: c.summary },
    { id: `${c.id}:example`, conceptId: c.id, front: c.workedExample.problem, back: c.workedExample.answer },
  ];
  c.keyIdeas.forEach((k, i) => {
    const m = k.match(/^(.+?)\s*(?:→|:|⇔)\s*(.+)$/);
    if (m) cards.push({ id: `${c.id}:key${i}`, conceptId: c.id, front: `${m[1]} → ?`, back: m[2] });
  });
  for (const mis of misconceptions.filter((m) => m.conceptId === c.id)) {
    cards.push({ id: `${c.id}:${mis.id}`, conceptId: c.id, front: `Common trap: “${mis.name}”. What is the correct idea?`, back: mis.correctExplanation });
  }
  return cards;
}

function Flashcards({ conceptId }: { conceptId: string }) {
  const { ws, dispatch } = useCortex();
  const [scope, setScope] = useState<'concept' | 'all'>('concept');
  const [flipped, setFlipped] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const deck = useMemo(() => {
    const list = scope === 'concept' ? buildCards(conceptById[conceptId]) : concepts.filter((c) => ws.profile.subjects.includes(c.subject)).flatMap(buildCards);
    return list
      .map((card) => ({ card, state: ws.flashcards[card.id] }))
      .sort((a, b) => (a.state?.due ?? 0) - (b.state?.due ?? 0));
  }, [scope, conceptId, ws.flashcards, ws.profile.subjects]);
  const due = deck.filter((d) => !d.state || d.state.due <= now);
  const current = due[0];
  const review = (knew: boolean) => {
    if (!current) return;
    dispatch({ type: 'FLASHCARD', cardId: current.card.id, state: reviewFlashcard(current.state?.box ?? 0, knew, Date.now()) });
    setFlipped(false);
    setNow(Date.now());
  };
  useEffect(() => setFlipped(false), [conceptId, scope]);

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <div className="flex items-center justify-between mb-3">
          <Tabs value={scope} onChange={setScope} tabs={[{ id: 'concept', label: 'This concept' }, { id: 'all', label: 'All my subjects' }]} />
          <span className="text-xs text-muted num">
            {due.length} due · {deck.length} cards
          </span>
        </div>
        {current ? (
          <div>
            <button onClick={() => setFlipped((f) => !f)} className="w-full text-left card p-8 min-h-[220px] flex flex-col justify-center hover:border-faint/40 transition" aria-label={flipped ? 'Card back. Click to show front.' : 'Card front. Click to reveal answer.'}>
              <span className="label mb-3">{flipped ? 'Answer' : conceptById[current.card.conceptId].title}</span>
              <AnimatePresence mode="wait">
                <motion.p key={String(flipped)} initial={{ opacity: 0, rotateX: -20 }} animate={{ opacity: 1, rotateX: 0 }} exit={{ opacity: 0 }} className={clsx('leading-relaxed', flipped ? 'text-sm text-ink/90' : 'text-base text-ink')}>
                  {flipped ? current.card.back : current.card.front}
                </motion.p>
              </AnimatePresence>
              {!flipped && <span className="text-2xs text-faint mt-6">Recall the answer, then click to check.</span>}
            </button>
            <div className="flex justify-center gap-2 mt-4">
              {flipped ? (
                <>
                  <button className="btn-secondary" onClick={() => review(false)}>
                    <RotateCcw size={14} /> Not yet
                  </button>
                  <button className="btn-primary" onClick={() => review(true)}>
                    <Check size={14} /> Knew it
                  </button>
                </>
              ) : (
                <button className="btn-secondary" onClick={() => setFlipped(true)}>
                  Reveal answer
                </button>
              )}
            </div>
          </div>
        ) : (
          <Card>
            <EmptyState icon={<CheckCircle2 size={18} />} title="Nothing due right now" body="Cards come back on a spaced schedule (1, 2, 4, 8, 16 days) as you get them right." action={<button className="btn-secondary btn-sm" onClick={() => setScope('all')}>Review all subjects</button>} />
          </Card>
        )}
      </div>
      <Card className="p-5 h-fit">
        <h3 className="label mb-3">Leitner boxes</h3>
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((box) => {
            const count = deck.filter((d) => (d.state?.box ?? 0) === box).length;
            return (
              <div key={box} className="flex items-center gap-2 text-xs">
                <span className="w-12 text-muted">Box {box}</span>
                <div className="flex-1 h-1.5 rounded-full bg-raised overflow-hidden">
                  <div className="h-full bg-accent" style={{ width: `${deck.length ? (count / deck.length) * 100 : 0}%` }} />
                </div>
                <span className="num w-5 text-right text-faint">{count}</span>
              </div>
            );
          })}
          <div className="flex items-center gap-2 text-xs">
            <span className="w-12 text-muted">New</span>
            <div className="flex-1" />
            <span className="num w-5 text-right text-faint">{deck.filter((d) => !d.state).length}</span>
          </div>
        </div>
        <p className="text-2xs text-faint mt-4 leading-relaxed">“Knew it” moves a card up a box (longer gap). “Not yet” sends it back to box 1. Flashcards support recall; they do not change mastery estimates.</p>
      </Card>
    </div>
  );
}

// ── Notes ─────────────────────────────────────────────────────────────────

function Notes({ conceptId }: { conceptId: string }) {
  const { ws, dispatch } = useCortex();
  const route = useRoute();
  const [query, setQuery] = useState('');
  const [onlyConcept, setOnlyConcept] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Note | null>(null);

  useEffect(() => {
    const id = route.params.get('note');
    const n = id && ws.notes.find((x) => x.id === id);
    if (n) setEditing(n);
    // only on navigation
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params.get('note')]);

  const list = ws.notes
    .filter((n) => !onlyConcept || n.conceptId === conceptId)
    .filter((n) => `${n.title} ${n.body}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.updatedAt - a.updatedAt);

  const newNote = () => {
    const now = Date.now();
    setEditing({ id: uid('n'), conceptId, title: '', body: '', createdAt: now, updatedAt: now });
  };
  const save = () => {
    if (!editing) return;
    dispatch({ type: 'UPSERT_NOTE', note: { ...editing, title: editing.title.trim() || 'Untitled note', updatedAt: Date.now() } });
    setEditing(null);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
          <input className="input pl-8" placeholder="Search notes" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search notes" />
        </div>
        <label className="flex items-center gap-2 text-xs text-muted">
          <input type="checkbox" checked={onlyConcept} onChange={(e) => setOnlyConcept(e.target.checked)} className="accent-[rgb(var(--accent))]" />
          Only {conceptById[conceptId].title}
        </label>
        <button className="btn-primary" onClick={newNote}>
          <Plus size={15} /> New note
        </button>
      </div>
      {list.length === 0 ? (
        <Card>
          <EmptyState icon={<FileText size={18} />} title={ws.notes.length ? 'No notes match' : 'No notes yet'} body="Notes are stored only in this browser. Explanations you write in lessons are saved here too." action={<button className="btn-secondary btn-sm" onClick={newNote}>Write a note</button>} />
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {list.map((n) => (
            <Card key={n.id} className="p-4 group">
              <div className="flex items-start gap-2">
                <button className="flex-1 text-left min-w-0" onClick={() => setEditing(n)}>
                  <h3 className="text-sm font-medium truncate">{n.title}</h3>
                  <p className="text-xs text-muted mt-1 line-clamp-3 whitespace-pre-wrap leading-relaxed">{n.body}</p>
                </button>
                <button className="btn-ghost btn-sm !px-1.5 opacity-60 group-hover:opacity-100" onClick={() => setConfirmDelete(n)} aria-label={`Delete note ${n.title}`}>
                  <Trash2 size={13} />
                </button>
              </div>
              <div className="flex items-center gap-2 mt-3 text-2xs text-faint">
                {n.conceptId && <span className="chip !h-5">{conceptById[n.conceptId]?.title}</span>}
                <span>{relTime(n.updatedAt)}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing && ws.notes.some((n) => n.id === editing.id) ? 'Edit note' : 'New note'}>
        {editing && (
          <div className="space-y-3">
            <input className="input" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} placeholder="Title" aria-label="Note title" />
            <select className="input" value={editing.conceptId ?? ''} onChange={(e) => setEditing({ ...editing, conceptId: e.target.value || undefined })} aria-label="Linked concept">
              <option value="">No linked concept</option>
              {concepts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <textarea className="input !h-48 py-2 resize-y leading-relaxed" value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })} placeholder="Write anything…" aria-label="Note body" />
            <div className="flex justify-end gap-2">
              <button className="btn-ghost" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button className="btn-primary" onClick={save}>
                Save note
              </button>
            </div>
          </div>
        )}
      </Modal>
      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Delete note?">
        <p className="text-sm text-muted">“{confirmDelete?.title}” will be permanently removed from this workspace.</p>
        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-ghost" onClick={() => setConfirmDelete(null)}>
            Cancel
          </button>
          <button
            className="btn bg-rose text-white hover:bg-rose/90"
            onClick={() => {
              if (confirmDelete) dispatch({ type: 'DELETE_NOTE', id: confirmDelete.id });
              setConfirmDelete(null);
            }}
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}
