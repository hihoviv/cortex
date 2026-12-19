import clsx from 'clsx';
import { CheckCircle2, Dumbbell, Flag, Gauge, GraduationCap, Layers, RotateCcw, Shuffle, Target, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Question } from '../types';
import { conceptById, concepts, misconceptionById, questionById } from '../data';
import { gradeResponse, makeEvidence } from '../engine/grading';
import { PRACTICE_MODES, selectPracticeQuestion, type PracticeMode } from '../engine/practice';
import { QuestionCard, type AnswerResult } from '../components/QuestionCard';
import { Card, EmptyState, MasteryBar, PageHeader } from '../components/ui';
import { useCortex } from '../store/CortexProvider';
import { href, navigate, useRoute } from '../lib/router';
import { pct } from '../lib/format';
import { uid } from '../lib/id';

const ICON: Record<PracticeMode, typeof Target> = {
  targeted: Target,
  mixed: Shuffle,
  misconception: Flag,
  exam: GraduationCap,
  spaced: RotateCcw,
  confidence: Gauge,
};

const LENGTH = { exam: 8, default: 6 };

export function PracticeArena() {
  const route = useRoute();
  const mode = route.params.get('mode') as PracticeMode | null;
  const conceptId = route.params.get('concept') ?? undefined;
  const misconceptionId = route.params.get('m') ?? undefined;
  const run = route.params.get('run');
  const valid = mode && PRACTICE_MODES.some((m) => m.id === mode);

  if (valid && run) return <Runner key={run} mode={mode} conceptId={conceptId} misconceptionId={misconceptionId} />;
  return <Home preselect={valid ? mode : null} conceptId={conceptId} misconceptionId={misconceptionId} />;
}

function Home({ preselect, conceptId, misconceptionId }: { preselect: PracticeMode | null; conceptId?: string; misconceptionId?: string }) {
  const { ws, derived } = useCortex();
  const [mode, setMode] = useState<PracticeMode>(preselect ?? 'targeted');
  const inScope = concepts.filter((c) => ws.profile.subjects.includes(c.subject));
  // Default to the weakest concept the student has actually worked on, so a
  // never-touched topic isn't suggested ahead of real gaps.
  const started = inScope.filter((c) => derived.mastery[c.id].evidenceCount > 0);
  const weakest = [...(started.length ? started : inScope)].sort((a, b) => derived.mastery[a.id].p - derived.mastery[b.id].p)[0];
  const [cid, setCid] = useState<string>(conceptId ?? weakest?.id ?? concepts[0].id);
  const openFindings = derived.findings.filter((f) => f.status !== 'resolved');
  const [mid, setMid] = useState<string | undefined>(misconceptionId ?? openFindings[0]?.misconceptionId);
  const sessions = ws.sessions.filter((s) => s.kind === 'practice').sort((a, b) => b.endedAt - a.endedAt).slice(0, 5);

  const start = () => navigate('practice', { mode, concept: mode === 'targeted' ? cid : undefined, m: mode === 'misconception' ? mid : undefined, run: uid('r') });
  const misconceptionDisabled = mode === 'misconception' && !mid;

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <PageHeader title="Practice Arena" description="Six modes, one engine. Each question comes with the reason it was chosen, and difficulty adapts as you go." />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-6">
        {PRACTICE_MODES.map((m) => {
          const I = ICON[m.id];
          const on = mode === m.id;
          return (
            <button key={m.id} onClick={() => setMode(m.id)} className={clsx('card p-4 text-left transition', on ? '!border-accent/60 ring-1 ring-accent/30' : 'hover:border-faint/40')} aria-pressed={on}>
              <div className="flex items-center gap-2">
                <I size={15} className={on ? 'text-accent' : 'text-muted'} />
                <span className="text-sm font-medium">{m.title}</span>
              </div>
              <p className="text-xs text-muted mt-1.5 leading-relaxed">{m.description}</p>
            </button>
          );
        })}
      </div>

      <Card className="p-5 mt-4 flex flex-wrap items-end gap-4">
        {mode === 'targeted' && (
          <label className="flex-1 min-w-[220px]">
            <span className="label">Concept</span>
            <select className="input mt-1.5" value={cid} onChange={(e) => setCid(e.target.value)}>
              {inScope.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} — {derived.mastery[c.id].evidenceCount ? pct(derived.mastery[c.id].p) : 'not started'}
                </option>
              ))}
            </select>
          </label>
        )}
        {mode === 'misconception' && (
          <label className="flex-1 min-w-[220px]">
            <span className="label">Pattern</span>
            {openFindings.length || mid ? (
              <select className="input mt-1.5" value={mid} onChange={(e) => setMid(e.target.value)}>
                {mid && !openFindings.some((f) => f.misconceptionId === mid) && <option value={mid}>{misconceptionById[mid]?.name}</option>}
                {openFindings.map((f) => (
                  <option key={f.misconceptionId} value={f.misconceptionId}>
                    {misconceptionById[f.misconceptionId].name} ({f.status})
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-sm text-muted mt-1.5">
                No open patterns. Pick one from the{' '}
                <a className="text-accent hover:underline" href={href('lab')}>
                  catalog
                </a>{' '}
                to practice anyway.
              </p>
            )}
          </label>
        )}
        {mode !== 'targeted' && mode !== 'misconception' && <p className="flex-1 text-sm text-muted">{PRACTICE_MODES.find((m) => m.id === mode)?.description}</p>}
        <div className="text-xs text-faint">{mode === 'exam' ? LENGTH.exam : LENGTH.default} questions</div>
        <button className="btn-primary" onClick={start} disabled={misconceptionDisabled}>
          <Dumbbell size={15} /> Start session
        </button>
      </Card>

      {sessions.length > 0 && (
        <div className="mt-8">
          <h2 className="text-sm font-semibold mb-3">Recent practice</h2>
          <div className="space-y-1.5">
            {sessions.map((s) => (
              <div key={s.id} className="flex items-center gap-3 px-4 h-11 rounded-lg border border-line text-sm">
                <span className="flex-1 truncate">{s.label}</span>
                <span className="num text-muted">
                  {s.correct}/{s.questions}
                </span>
                <span className="text-2xs text-faint w-28 text-right">{new Date(s.startedAt).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface Answered {
  question: Question;
  result: AnswerResult;
  reason: string;
}

function Runner({ mode, conceptId, misconceptionId }: { mode: PracticeMode; conceptId?: string; misconceptionId?: string }) {
  const { ws, derived, dispatch } = useCortex();
  const total = mode === 'exam' ? LENGTH.exam : LENGTH.default;
  const sessionId = useMemo(() => uid('s'), []);
  const [startedAt] = useState(() => Date.now());
  const [startMastery] = useState(() => Object.fromEntries(Object.entries(derived.mastery).map(([k, v]) => [k, v.p])));
  const [answered, setAnswered] = useState<Answered[]>([]);
  const [pendingExam, setPendingExam] = useState<Answered[]>([]);
  const [finished, setFinished] = useState(false);

  const pick = (done: Answered[]) =>
    selectPracticeQuestion({
      mode,
      conceptId,
      misconceptionId,
      mastery: derived.mastery,
      findings: derived.findings,
      goals: ws.profile.targetConcepts,
      subjects: ws.profile.subjects,
      session: done.map((a) => ({ questionId: a.question.id, correct: a.result.grade.correct })),
      recentEvidence: ws.evidence,
      now: Date.now(),
    });
  const [current, setCurrent] = useState(() => pick([]));
  const [submitted, setSubmitted] = useState(false);

  const all = mode === 'exam' ? pendingExam : answered;
  const title = PRACTICE_MODES.find((m) => m.id === mode)!.title;
  const label = `${title}${mode === 'targeted' && conceptId ? ` · ${conceptById[conceptId].title}` : mode === 'misconception' && misconceptionId ? ` · ${misconceptionById[misconceptionId]?.name}` : ''}`;

  const finish = (list: Answered[]) => {
    if (mode === 'exam') {
      // Exam: evidence is recorded at the end, all at once.
      dispatch({
        type: 'ADD_EVIDENCE',
        evidence: list.map((a, i) => makeEvidence(a.question, a.result.response, a.result.grade, { confidence: a.result.confidence, hintsUsed: 0, source: 'practice', ts: Date.now() + i, sessionId })),
      });
    }
    if (list.length) {
      dispatch({
        type: 'ADD_SESSION',
        session: { id: sessionId, kind: 'practice', label, startedAt, endedAt: Date.now(), conceptIds: [...new Set(list.map((a) => a.question.conceptId))], questions: list.length, correct: list.filter((a) => a.result.grade.correct).length },
      });
    }
    setFinished(true);
  };

  const onAnswered = (r: AnswerResult) => {
    if (!current) return;
    const entry = { question: current.question, result: r, reason: current.reason };
    setSubmitted(true);
    if (mode === 'exam') {
      setPendingExam((x) => [...x, entry]);
    } else {
      setAnswered((x) => [...x, entry]);
      dispatch({ type: 'ADD_EVIDENCE', evidence: [makeEvidence(current.question, r.response, r.grade, { confidence: r.confidence, hintsUsed: r.hintsUsed, source: 'practice', ts: Date.now(), sessionId })] });
    }
  };

  const next = () => {
    const list = mode === 'exam' ? pendingExam : answered;
    setSubmitted(false);
    if (list.length >= total) return finish(list);
    const n = pick(list);
    if (!n) return finish(list);
    setCurrent(n);
  };

  if (!current && !finished && all.length === 0) {
    return (
      <div className="p-6 lg:p-8 max-w-3xl mx-auto">
        <Card>
          <EmptyState
            icon={<Layers size={18} />}
            title="Nothing to practice in this mode yet"
            body={mode === 'spaced' ? 'Spaced review needs concepts you have already practiced.' : mode === 'confidence' ? 'Confidence building needs concepts with some evidence.' : 'No matching questions were found.'}
            action={
              <a className="btn-secondary btn-sm" href={href('practice', { mode: 'targeted' })}>
                Try targeted practice
              </a>
            }
          />
        </Card>
      </div>
    );
  }

  if (finished) return <Summary list={all} label={label} mode={mode} startMastery={startMastery} />;

  return (
    <div className="p-6 lg:p-8 max-w-3xl mx-auto">
      <div className="flex items-center justify-between gap-3 mb-2">
        <div>
          <a href={href('practice')} className="text-xs text-muted hover:text-ink">
            ← Practice Arena
          </a>
          <h1 className="text-lg font-semibold mt-1">{label}</h1>
        </div>
        <button className="btn-ghost btn-sm" onClick={() => finish(all)}>
          End session
        </button>
      </div>
      <div className="flex items-center gap-3 mb-5">
        <div className="flex-1 h-1.5 rounded-full bg-raised overflow-hidden">
          <div className="h-full bg-accent transition-all" style={{ width: `${(all.length / total) * 100}%` }} />
        </div>
        <span className="text-xs text-muted num">
          {Math.min(all.length + (submitted ? 0 : 1), total)} / {total}
        </span>
      </div>
      {mode === 'exam' && <p className="text-xs text-amber mb-3">Exam mode: feedback, hints and evidence are held until the end, like a real test.</p>}
      {current && (
        <QuestionCard
          key={`${current.question.id}-${all.length}`}
          question={current.question}
          reason={current.reason}
          deferFeedback={mode === 'exam'}
          allowHints={mode !== 'exam'}
          onAnswered={onAnswered}
          onNext={next}
          nextLabel={all.length >= total ? 'See summary' : 'Next question'}
        />
      )}
    </div>
  );
}

function Summary({ list, label, mode, startMastery }: { list: Answered[]; label: string; mode: PracticeMode; startMastery: Record<string, number> }) {
  const { derived } = useCortex();
  const correct = list.filter((a) => a.result.grade.correct).length;
  const touched = [...new Set(list.map((a) => a.question.conceptId))];
  const sure = list.filter((a) => a.result.confidence === 3);
  const sureWrong = sure.filter((a) => !a.result.grade.correct).length;
  const guess = list.filter((a) => a.result.confidence === 1);
  const guessRight = guess.filter((a) => a.result.grade.correct).length;
  const flagged = list.filter((a) => a.result.grade.misconceptionId);

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto">
      <a href={href('practice')} className="text-xs text-muted hover:text-ink">
        ← Practice Arena
      </a>
      <h1 className="text-xl font-semibold mt-2">Session summary</h1>
      <p className="text-sm text-muted">{label}</p>

      <div className="grid sm:grid-cols-3 gap-3 mt-6">
        <Card className="p-4">
          <div className="label">Score</div>
          <div className="num text-2xl font-semibold mt-1">
            {correct}/{list.length}
          </div>
        </Card>
        <Card className="p-4">
          <div className="label">Calibration</div>
          <p className="text-xs text-muted mt-1.5 leading-relaxed">
            {sure.length ? `${sure.length - sureWrong} of ${sure.length} “sure” answers were right.` : 'No “sure” answers.'} {guess.length ? `${guessRight} of ${guess.length} guesses were right.` : ''}
          </p>
        </Card>
        <Card className="p-4">
          <div className="label">Patterns seen</div>
          <p className="text-xs text-muted mt-1.5">
            {flagged.length ? `${flagged.length} answer${flagged.length > 1 ? 's' : ''} matched a known misconception.` : 'No misconception-linked answers.'}
          </p>
        </Card>
      </div>

      <Card className="p-5 mt-4">
        <h2 className="label mb-3">Estimate changes</h2>
        <div className="space-y-3">
          {touched.map((cid) => {
            const before = startMastery[cid] ?? 0;
            const after = derived.mastery[cid].p;
            const d = after - before;
            return (
              <div key={cid} className="flex items-center gap-3 text-sm">
                <span className="w-48 truncate">{conceptById[cid].title}</span>
                <MasteryBar value={after} status={derived.mastery[cid].status} className="flex-1" />
                <span className={clsx('num w-28 text-right text-xs', d > 0.005 ? 'text-teal' : d < -0.005 ? 'text-rose' : 'text-muted')}>
                  {pct(before)} → {pct(after)}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="p-5 mt-4">
        <h2 className="label mb-3">{mode === 'exam' ? 'Review your answers' : 'Questions'}</h2>
        <ol className="space-y-3">
          {list.map((a, i) => {
            const q = questionById[a.question.id];
            const g = gradeResponse(q, a.result.response);
            const choice = q.choices?.find((c) => c.id === a.result.response);
            const right = q.choices?.find((c) => c.id === q.answer);
            return (
              <li key={i} className="flex gap-3 text-sm">
                {g.correct ? <CheckCircle2 size={16} className="text-teal shrink-0 mt-0.5" /> : <XCircle size={16} className="text-rose shrink-0 mt-0.5" />}
                <div className="min-w-0">
                  <p className="text-ink/90">{q.prompt}</p>
                  <p className="text-xs text-muted mt-1">
                    You: {choice?.text ?? a.result.response}
                    {!g.correct && <> · Correct: {right?.text ?? String(q.answer)}</>}
                  </p>
                  {!g.correct && <p className="text-xs text-faint mt-1 leading-relaxed">{q.explanation}</p>}
                  {g.misconceptionId && (
                    <a className="text-xs text-rose hover:underline" href={href('lab', { m: g.misconceptionId })}>
                      Matches: {misconceptionById[g.misconceptionId]?.name}
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </Card>

      <div className="flex gap-2 mt-6">
        <a className="btn-primary" href={href('practice', { mode, run: uid('r') })}>
          Practice again
        </a>
        <a className="btn-secondary" href={href('path')}>
          Learning path
        </a>
        <a className="btn-ghost" href={href('analytics')}>
          Analytics
        </a>
      </div>
    </div>
  );
}
