import clsx from 'clsx';
import { AlertTriangle, ArrowLeftRight, BookOpen, CheckCircle2, ChevronRight, FlaskConical, Info, Search, Target } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Misconception, MisconceptionFinding, MisconceptionStatus } from '../types';
import { conceptById, misconceptionById, misconceptions, questionById, subjectById } from '../data';
import { MISCONCEPTION_PARAMS, FINDING_LABEL } from '../engine/misconceptions';
import { makeEvidence } from '../engine/grading';
import { QuestionCard } from '../components/QuestionCard';
import { Card, EmptyState, FindingBadge, PageHeader, Tabs } from '../components/ui';
import { Visualization, VIZ } from '../components/viz';
import { useCortex } from '../store/CortexProvider';
import { href, navigate, useRoute } from '../lib/router';
import { relTime, shortDate } from '../lib/format';
import { uid } from '../lib/id';

const ORDER: MisconceptionStatus[] = ['recurring', 'resolving', 'single', 'resolved'];

export function MisconceptionLab() {
  const route = useRoute();
  const { derived } = useCortex();
  const selected = route.params.get('m');
  const [view, setView] = useState<'mine' | 'catalog'>('mine');
  const findings = useMemo(() => [...derived.findings].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || b.lastSeen - a.lastSeen), [derived.findings]);
  const findingFor = (id: string) => findings.find((f) => f.misconceptionId === id);

  if (selected && misconceptionById[selected]) {
    return <Detail m={misconceptionById[selected]} finding={findingFor(selected)} />;
  }

  const counts = Object.fromEntries(ORDER.map((s) => [s, findings.filter((f) => f.status === s).length])) as Record<MisconceptionStatus, number>;

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <PageHeader
        title="Misconception Lab"
        description="Specific, evidence-backed patterns in your answers — and activities that target each one. One wrong answer is treated as a possible slip; a pattern needs repeated evidence."
        actions={<Tabs value={view} onChange={setView} tabs={[{ id: 'mine', label: `My patterns (${findings.length})` }, { id: 'catalog', label: `Catalog (${misconceptions.length})` }]} />}
      />

      <Disclaimer />

      {view === 'mine' ? (
        findings.length === 0 ? (
          <Card className="mt-6">
            <EmptyState
              icon={<FlaskConical size={18} />}
              title="No patterns detected yet"
              body="Misconceptions are inferred from which wrong answers you choose. Take a diagnostic or practice to give CORTEX something to look at."
              action={
                <a className="btn-primary btn-sm" href={href('diagnostics')}>
                  Start a diagnostic
                </a>
              }
            />
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
              {ORDER.map((s) => (
                <Card key={s} className="p-4">
                  <FindingBadge status={s} />
                  <div className="num text-2xl font-semibold mt-2">{counts[s]}</div>
                  <p className="text-2xs text-faint mt-0.5">{STATUS_HELP[s]}</p>
                </Card>
              ))}
            </div>
            <div className="mt-6 space-y-2">
              {findings.map((f) => (
                <FindingRow key={f.misconceptionId} f={f} />
              ))}
            </div>
          </>
        )
      ) : (
        <Catalog findingFor={findingFor} />
      )}
    </div>
  );
}

const STATUS_HELP: Record<MisconceptionStatus, string> = {
  recurring: 'Seen on 2+ different questions',
  resolving: 'Correct since the last occurrence',
  single: 'Seen once — may be a slip',
  resolved: 'Consistently correct since',
};

function Disclaimer() {
  return (
    <div className="mt-5 flex gap-2.5 rounded-lg border border-line bg-raised/50 px-4 py-3 text-xs text-muted leading-relaxed">
      <Info size={14} className="shrink-0 mt-0.5 text-faint" />
      <p>
        These are tentative observations about answer patterns on specific questions, not judgments about ability, and not a diagnosis of any learning difficulty. A finding is labeled <em>recurring</em> only when it appears on at least {MISCONCEPTION_PARAMS.recurringMinQuestions} different questions and in at least {Math.round(MISCONCEPTION_PARAMS.recurringMinRate * 100)}% of the chances you had to show it.
      </p>
    </div>
  );
}

function FindingRow({ f }: { f: MisconceptionFinding }) {
  const m = misconceptionById[f.misconceptionId];
  const c = conceptById[f.conceptId];
  return (
    <a href={href('lab', { m: m.id })} className="card p-4 flex items-center gap-4 hover:border-faint/40 transition group">
      <div className={clsx('w-9 h-9 rounded-lg grid place-items-center shrink-0', f.status === 'recurring' ? 'bg-rose/10 text-rose' : f.status === 'resolved' ? 'bg-teal/10 text-teal' : 'bg-amber/10 text-amber')}>
        {f.status === 'resolved' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium">{m.name}</span>
          <FindingBadge status={f.status} />
        </div>
        <p className="text-xs text-muted mt-0.5 truncate">
          {c.title} · {f.occurrences.length} of {f.opportunities} opportunities · {f.distinctQuestions} distinct question{f.distinctQuestions === 1 ? '' : 's'} · last seen {relTime(f.lastSeen)}
        </p>
      </div>
      <ChevronRight size={16} className="text-faint group-hover:text-ink" />
    </a>
  );
}

function Catalog({ findingFor }: { findingFor: (id: string) => MisconceptionFinding | undefined }) {
  const [q, setQ] = useState('');
  const list = misconceptions.filter((m) => `${m.name} ${m.description} ${conceptById[m.conceptId].title}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="mt-6">
      <div className="relative max-w-sm mb-4">
        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
        <input className="input pl-8" placeholder="Search misconceptions" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search misconceptions" />
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        {list.map((m) => {
          const f = findingFor(m.id);
          const c = conceptById[m.conceptId];
          return (
            <a key={m.id} href={href('lab', { m: m.id })} className="card p-4 hover:border-faint/40 transition">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">{m.name}</span>
                {f && <FindingBadge status={f.status} />}
              </div>
              <p className="text-2xs text-faint mt-0.5">
                {subjectById[c.subject].title} · {c.title}
              </p>
              <p className="text-xs text-muted mt-2 line-clamp-2 leading-relaxed">{m.description}</p>
            </a>
          );
        })}
      </div>
    </div>
  );
}

function Detail({ m, finding: f }: { m: Misconception; finding?: MisconceptionFinding }) {
  const { dispatch } = useCortex();
  const c = conceptById[m.conceptId];
  const [reviewKey, setReviewKey] = useState(0);
  const [stepsDone, setStepsDone] = useState<number[]>([]);
  const reviewQ = questionById[m.reviewQuestionId];
  const sessionId = useMemo(() => uid('s'), []);
  const vizId = m.activity.vizId ?? c.visualization;

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <a href={href('lab')} className="text-xs text-muted hover:text-ink">
        ← Misconception Lab
      </a>
      <div className="flex flex-wrap items-start justify-between gap-4 mt-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-semibold tracking-tight">{m.name}</h1>
            {f ? <FindingBadge status={f.status} /> : <span className="chip">Not observed in your answers</span>}
          </div>
          <p className="text-sm text-muted mt-1">
            Concept:{' '}
            <a className="text-accent hover:underline" href={href('map', { concept: c.id })}>
              {c.title}
            </a>
          </p>
        </div>
        <div className="flex gap-2">
          <a className="btn-secondary btn-sm" href={href('studio', { concept: c.id })}>
            <BookOpen size={13} /> Lesson
          </a>
          <a className="btn-primary btn-sm" href={href('practice', { mode: 'misconception', m: m.id })}>
            <Target size={13} /> Targeted practice
          </a>
        </div>
      </div>

      <div className="grid lg:grid-cols-5 gap-6 mt-6">
        <div className="lg:col-span-3 space-y-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <Card className="p-5 border-rose/30">
              <h3 className="label text-rose mb-2">The likely thinking</h3>
              <p className="text-sm text-ink/90 leading-relaxed">{m.description}</p>
            </Card>
            <Card className="p-5 border-teal/30">
              <h3 className="label text-teal mb-2">The correct idea</h3>
              <p className="text-sm text-ink/90 leading-relaxed">{m.correctExplanation}</p>
            </Card>
          </div>
          {m.contrast && (
            <Card className="p-4 flex items-center justify-center gap-4 text-sm">
              <span className="font-medium">{m.contrast[0]}</span>
              <ArrowLeftRight size={16} className="text-faint" />
              <span className="font-medium">{m.contrast[1]}</span>
            </Card>
          )}

          <Card className="p-5">
            <h3 className="text-sm font-semibold">Targeted activity · {m.activity.title}</h3>
            <ol className="mt-3 space-y-2">
              {m.activity.steps.map((s, i) => {
                const done = stepsDone.includes(i);
                return (
                  <li key={i}>
                    <label className="flex items-start gap-3 text-sm cursor-pointer">
                      <input type="checkbox" className="w-4 h-4 mt-0.5 accent-[rgb(var(--accent))]" checked={done} onChange={() => setStepsDone(done ? stepsDone.filter((x) => x !== i) : [...stepsDone, i])} />
                      <span className={clsx('leading-relaxed', done ? 'text-faint line-through' : 'text-ink/90')}>{s}</span>
                    </label>
                  </li>
                );
              })}
            </ol>
            {vizId && (
              <div className="mt-5 pt-5 border-t border-line">
                <p className="text-xs text-muted mb-3">{VIZ[vizId].description}</p>
                <Visualization id={vizId} />
              </div>
            )}
          </Card>

          {reviewQ && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold">Check yourself</h3>
                <button className="btn-ghost btn-sm" onClick={() => setReviewKey((k) => k + 1)}>
                  Reset question
                </button>
              </div>
              <QuestionCard
                key={reviewKey}
                question={reviewQ}
                reason="Review item chosen because it offers this exact misconception as a distractor."
                onAnswered={(r) =>
                  dispatch({ type: 'ADD_EVIDENCE', evidence: [makeEvidence(reviewQ, r.response, r.grade, { confidence: r.confidence, hintsUsed: r.hintsUsed, source: 'review', ts: Date.now(), sessionId })] })
                }
                onNext={() => navigate('practice', { mode: 'misconception', m: m.id })}
                nextLabel="More targeted practice"
              />
            </div>
          )}
        </div>

        <div className="lg:col-span-2 space-y-6">
          <Card className="p-5">
            <h3 className="label mb-3">Why CORTEX thinks this</h3>
            {f ? (
              <>
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-2xs text-faint">Occurrences</dt>
                    <dd className="num font-semibold">
                      {f.occurrences.length} / {f.opportunities}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-2xs text-faint">Distinct questions</dt>
                    <dd className="num font-semibold">{f.distinctQuestions}</dd>
                  </div>
                  <div>
                    <dt className="text-2xs text-faint">First seen</dt>
                    <dd>{shortDate(f.firstSeen)}</dd>
                  </div>
                  <div>
                    <dt className="text-2xs text-faint">Correct since last</dt>
                    <dd className="num font-semibold">{f.correctSinceLast}</dd>
                  </div>
                </dl>
                <p className="text-xs text-muted mt-4 leading-relaxed">{explainStatus(f)}</p>
              </>
            ) : (
              <p className="text-sm text-muted">You haven’t shown this pattern. This page is here as a reference — the activity and check still work.</p>
            )}
          </Card>

          {f && (
            <Card className="p-5">
              <h3 className="label mb-3">Supporting answers</h3>
              <ul className="space-y-3">
                {f.occurrences.map((e) => {
                  const q = questionById[e.questionId];
                  const choice = q?.choices?.find((ch) => ch.id === e.response);
                  const numeric = q?.numericMisconceptions?.find((n) => String(n.value) === e.response);
                  return (
                    <li key={e.id} className="text-xs border-l-2 border-rose/50 pl-3">
                      <p className="text-ink/90 line-clamp-2">{q?.prompt}</p>
                      <p className="text-muted mt-1">
                        Answered <span className="text-rose font-medium">“{choice?.text ?? e.response}”</span> · {e.source} · {relTime(e.ts)}
                      </p>
                      {(choice?.rationale || numeric?.rationale) && <p className="text-faint mt-0.5 italic">{choice?.rationale ?? numeric?.rationale}</p>}
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function explainStatus(f: MisconceptionFinding): string {
  const P = MISCONCEPTION_PARAMS;
  const rate = Math.round((f.occurrences.length / Math.max(1, f.opportunities)) * 100);
  switch (f.status) {
    case 'single':
      return `Seen once out of ${f.opportunities} chances (${rate}%). That could easily be a slip, so CORTEX is watching for it rather than acting on it. It becomes “recurring” only if it shows up on another question.`;
    case 'recurring':
      return `Seen on ${f.distinctQuestions} different questions, ${rate}% of the chances you had. That meets the threshold (≥ ${P.recurringMinQuestions} questions, ≥ ${Math.round(P.recurringMinRate * 100)}%) for a ${FINDING_LABEL.recurring.toLowerCase()} pattern, so it is prioritized in your learning path.`;
    case 'resolving':
      return `You’ve answered ${f.correctSinceLast} opportunity item${f.correctSinceLast === 1 ? '' : 's'} correctly since it last appeared. ${P.resolveStreak} correct in a row marks it resolved.`;
    case 'resolved':
      return `Answered correctly ${f.correctSinceLast} times in a row since it last appeared, so it is marked resolved. If it reappears, it will be flagged again.`;
  }
}
