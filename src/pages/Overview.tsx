import clsx from 'clsx';
import { AlertTriangle, ArrowRight, CalendarClock, CheckCircle2, Flame, Sparkles, TrendingUp, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { concepts, conceptById, misconceptionById, subjects } from '../data';
import { Card, DemoLabel, EmptyState, FindingBadge, MasteryBar, SectionTitle, StatusBadge, StatusDot } from '../components/ui';
import { ChartCard, ChartTooltip, SUBJECT_SLOT, axisProps, useChartTheme } from '../components/charts';
import { useCortex } from '../store/CortexProvider';
import { useTour } from '../tour/TourProvider';
import { href, useRoute } from '../lib/router';
import { pct, relTime } from '../lib/format';
import { DAY, masteryOverTime, minutesInRange, streak } from '../lib/analytics';
import { PATH_KIND, activityHref } from './LearningPath';
import { STATUS_ORDER, statusRgb } from '../lib/status';
import { STATUS_LABEL } from '../engine/mastery';
import type { MasteryStatus } from '../types';

export function Overview() {
  const { ws, derived } = useCortex();
  const route = useRoute();
  const tour = useTour();
  const t = useChartTheme();
  const [hideDelta, setHideDelta] = useState(false);
  const now = derived.now;

  const mySubjects = subjects.filter((s) => ws.profile.subjects.includes(s.id));
  const inScope = concepts.filter((c) => ws.profile.subjects.includes(c.subject));
  const m = derived.mastery;
  const counts = STATUS_ORDER.reduce((acc, s) => ({ ...acc, [s]: inScope.filter((c) => m[c.id].status === s).length }), {} as Record<MasteryStatus, number>);
  const open = derived.findings.filter((f) => f.status === 'recurring' || f.status === 'single' || f.status === 'resolving');
  const trend = useMemo(() => masteryOverTime(ws, 21, now, ws.profile.subjects), [ws, now]);
  const weekMin = minutesInRange(ws.sessions, now - 7 * DAY, now);
  const days = streak(ws.evidence, now);
  const next = (ws.path?.items ?? []).filter((i) => i.status === 'pending' || i.status === 'accepted');
  const today = next.filter((i) => i.day === next[0]?.day);
  const gaps = inScope
    .filter((c) => m[c.id].evidenceCount > 0 && (m[c.id].status === 'developing' || m[c.id].status === 'misconception' || m[c.id].status === 'needs-review'))
    .sort((a, b) => m[a.id].effective - m[b.id].effective)
    .slice(0, 5);
  const review = inScope.filter((c) => m[c.id].status === 'needs-review');

  // Tour delta (snapshot captured when the guided demo began).
  const showDelta = route.params.get('delta') === '1' && tour.snapshot && !hideDelta;
  const deltas = showDelta
    ? Object.entries(m)
        .map(([id, r]) => ({ id, before: tour.snapshot![id] ?? r.p, after: r.p }))
        .filter((d) => Math.abs(d.after - d.before) >= 0.01)
        .sort((a, b) => Math.abs(b.after - b.before) - Math.abs(a.after - a.before))
        .slice(0, 6)
    : [];

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <p className="label">Overview</p>
            {ws.kind === 'demo' && <DemoLabel />}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight mt-1">
            {greeting}, {ws.profile.displayName.split(' ')[0]}
          </h1>
          <p className="text-sm text-muted mt-1">
            {open.some((f) => f.status === 'recurring')
              ? `One thing to focus on: ${misconceptionById[open.find((f) => f.status === 'recurring')!.misconceptionId].name.toLowerCase()}.`
              : next[0]
                ? `Next up: ${PATH_KIND[next[0].kind].label.toLowerCase()} on ${conceptById[next[0].conceptId].title}.`
                : ws.evidence.length
                  ? 'Generate a learning path to get your next recommendation.'
                  : 'Start with a short diagnostic so CORTEX can see where you are.'}
          </p>
        </div>
        <div className="flex gap-2">
          <a className="btn-secondary btn-sm" href={href('diagnostics')}>
            Run a diagnostic
          </a>
          <a className="btn-primary btn-sm" href={next[0] ? activityHref(next[0]) : href('path')}>
            Continue learning <ArrowRight size={14} />
          </a>
        </div>
      </div>

      {showDelta && (
        <Card className="mt-6 p-5 border-accent/40 bg-accent/5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <TrendingUp size={15} className="text-accent" /> What changed during this demo
              </h2>
              <p className="text-xs text-muted mt-1">Estimates now versus when the guided demo started. Each change comes from answers logged on the way.</p>
            </div>
            <button className="btn-ghost btn-sm !px-1.5" onClick={() => setHideDelta(true)} aria-label="Dismiss">
              <X size={14} />
            </button>
          </div>
          {deltas.length ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
              {deltas.map((d) => (
                <a key={d.id} href={href('map', { concept: d.id })} className="rounded-lg border border-line bg-surface px-3 py-2.5 hover:border-faint/50">
                  <div className="text-sm truncate">{conceptById[d.id].title}</div>
                  <div className="flex items-center gap-2 mt-1 text-xs">
                    <span className="num text-muted">{pct(d.before)}</span>
                    <ArrowRight size={11} className="text-faint" />
                    <span className="num font-semibold">{pct(d.after)}</span>
                    <span className={clsx('num ml-auto', d.after > d.before ? 'text-teal' : 'text-rose')}>
                      {d.after > d.before ? '+' : ''}
                      {Math.round((d.after - d.before) * 100)} pts
                    </span>
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted mt-3">No estimates have moved yet — answer the diagnostic or lesson checks and come back.</p>
          )}
        </Card>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
        <StatCard label="Mastered" value={`${counts.mastered ?? 0}`} sub={`of ${inScope.length} concepts`} icon={<CheckCircle2 size={14} className="text-teal" />} />
        <StatCard label="Active patterns" value={`${open.filter((f) => f.status === 'recurring').length}`} sub={(() => { const n = open.filter((f) => f.status === 'single').length; return n === 1 ? '1 possible slip being watched' : `${n} possible slips being watched`; })()} icon={<AlertTriangle size={14} className="text-rose" />} />
        <StatCard label="Due for review" value={`${review.length}`} sub={review[0] ? review.map((c) => c.title).slice(0, 2).join(', ') : 'Nothing has faded'} icon={<CalendarClock size={14} className="text-amber" />} />
        <StatCard label="This week" value={`${weekMin} min`} sub={days ? `${days}-day activity streak` : 'No activity streak yet'} icon={<Flame size={14} className="text-accent" />} />
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2 space-y-6">
          <ChartCard
            title="Average mastery estimate, last 3 weeks"
            description="Mean estimate across each subject’s concepts, replayed from your evidence day by day."
            legend={mySubjects.map((s) => ({ label: s.title, color: t[SUBJECT_SLOT[s.id]] }))}
            empty={ws.evidence.length ? false : 'Your trend appears after your first answers.'}
            table={{ columns: ['Day', ...mySubjects.map((s) => s.title)], rows: trend.map((p) => [p.label, ...mySubjects.map((s) => pct(p[s.id]))]) }}
          >
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    {mySubjects.map((s) => (
                      <linearGradient key={s.id} id={`ov-${s.id}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={t[SUBJECT_SLOT[s.id]]} stopOpacity={0.18} />
                        <stop offset="100%" stopColor={t[SUBJECT_SLOT[s.id]]} stopOpacity={0} />
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid stroke={t.grid} vertical={false} />
                  <XAxis dataKey="label" {...axisProps(t)} interval="preserveStartEnd" minTickGap={28} />
                  <YAxis domain={[0, 1]} ticks={[0, 0.5, 1]} tickFormatter={(v) => `${Math.round(v * 100)}%`} {...axisProps(t)} />
                  <Tooltip content={<ChartTooltip format={(v) => pct(v)} />} cursor={{ stroke: t.axis, strokeDasharray: '3 3' }} />
                  {mySubjects.map((s) => (
                    <Area key={s.id} type="monotone" dataKey={s.id} name={s.title} stroke={t[SUBJECT_SLOT[s.id]]} strokeWidth={2} fill={`url(#ov-${s.id})`} dot={false} activeDot={{ r: 4, stroke: t.surface, strokeWidth: 2 }} isAnimationActive={false} />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <Card className="p-5">
            <SectionTitle
              title="Today’s plan"
              hint={ws.path ? `${today.reduce((s, i) => s + i.minutes, 0)} of ${ws.profile.minutesPerDay} min` : undefined}
              action={
                <a className="text-xs text-accent hover:underline" href={href('path')}>
                  Full path
                </a>
              }
            />
            {!ws.path ? (
              <EmptyState icon={<Sparkles size={18} />} title="No learning path yet" body="Generate one from your goals and evidence." action={<a className="btn-primary btn-sm" href={href('path')}>Open Learning Path</a>} />
            ) : today.length === 0 ? (
              <p className="text-sm text-muted py-4">All caught up. Regenerate your path for new recommendations.</p>
            ) : (
              <div className="space-y-2 mt-3">
                {today.map((it) => {
                  const K = PATH_KIND[it.kind];
                  return (
                    <a key={it.id} href={activityHref(it)} className="flex items-center gap-3 rounded-lg border border-line px-3 py-2.5 hover:border-faint/50 group">
                      <div className={clsx('w-8 h-8 rounded-md grid place-items-center shrink-0', K.color)}>
                        <K.icon size={15} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">
                          {K.label} · {conceptById[it.conceptId].title}
                        </div>
                        <div className="text-xs text-muted truncate">{it.reasons[0]}</div>
                      </div>
                      <span className="text-2xs text-faint num">{it.minutes} min</span>
                      <ArrowRight size={14} className="text-faint group-hover:text-ink" />
                    </a>
                  );
                })}
              </div>
            )}
            {next.length > today.length && <p className="text-2xs text-faint mt-3">Then {next.length - today.length} more step{next.length - today.length > 1 ? 's' : ''} over the coming days.</p>}
          </Card>

          <Card className="p-5">
            <SectionTitle title="Mastery by subject" />
            <div className="space-y-5 mt-3">
              {mySubjects.map((s) => {
                const cs = inScope.filter((c) => c.subject === s.id);
                const mastered = cs.filter((c) => m[c.id].status === 'mastered').length;
                return (
                  <div key={s.id}>
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="font-medium">{s.title}</span>
                      <span className="text-xs text-muted num">
                        {mastered}/{cs.length} mastered
                      </span>
                    </div>
                    <div className="flex gap-[2px] mt-2 h-2.5" role="img" aria-label={`${s.title}: ${cs.map((c) => `${c.title} ${m[c.id].status}`).join(', ')}`}>
                      {cs.map((c) => (
                        <a key={c.id} href={href('map', { concept: c.id })} className="flex-1 rounded-[3px] transition hover:opacity-80" style={{ background: statusRgb(m[c.id].status, m[c.id].status === 'not-started' ? 0.3 : 1) }} title={`${c.title} — ${m[c.id].status}`} />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-4">
              {STATUS_ORDER.map((s) => (
                <span key={s} className="flex items-center gap-1.5 text-2xs text-muted">
                  <StatusDot status={s} size={7} /> <StatusLabel s={s} /> {counts[s] ?? 0}
                </span>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <SectionTitle
              title="Misconceptions"
              action={
                <a className="text-xs text-accent hover:underline" href={href('lab')}>
                  Open lab
                </a>
              }
            />
            {open.length === 0 ? (
              <p className="text-sm text-muted mt-2">No open patterns. Nice.</p>
            ) : (
              <div className="space-y-2.5 mt-3">
                {open.slice(0, 4).map((f) => (
                  <a key={f.misconceptionId} href={href('lab', { m: f.misconceptionId })} className="block group">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm truncate group-hover:text-accent">{misconceptionById[f.misconceptionId].name}</span>
                      <FindingBadge status={f.status} />
                    </div>
                    <p className="text-2xs text-faint mt-0.5">
                      {conceptById[f.conceptId].title} · {f.occurrences.length}/{f.opportunities} opportunities
                    </p>
                  </a>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <SectionTitle title="Biggest gaps" />
            {gaps.length === 0 ? (
              <p className="text-sm text-muted mt-2">{ws.evidence.length ? 'No weak spots among the concepts you’ve started.' : 'No evidence yet.'}</p>
            ) : (
              <div className="space-y-3 mt-3">
                {gaps.map((c) => (
                  <a key={c.id} href={href('map', { concept: c.id })} className="block group">
                    <div className="flex items-center justify-between text-sm">
                      <span className="truncate group-hover:text-accent">{c.title}</span>
                      <StatusBadge status={m[c.id].status} />
                    </div>
                    <MasteryBar value={m[c.id].effective} status={m[c.id].status} className="mt-1" />
                  </a>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <SectionTitle
              title="Recent sessions"
              action={
                <a className="text-xs text-accent hover:underline" href={href('analytics')}>
                  Analytics
                </a>
              }
            />
            {ws.sessions.length === 0 ? (
              <p className="text-sm text-muted mt-2">Nothing yet.</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {[...ws.sessions]
                  .sort((a, b) => b.startedAt - a.startedAt)
                  .slice(0, 5)
                  .map((s) => (
                    <li key={s.id} className="flex items-center gap-3 text-sm">
                      <span className="flex-1 truncate">{s.label}</span>
                      {s.questions > 0 && (
                        <span className="num text-xs text-muted">
                          {s.correct}/{s.questions}
                        </span>
                      )}
                      <span className="text-2xs text-faint w-20 text-right">{relTime(s.startedAt, now)}</span>
                    </li>
                  ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, icon }: { label: string; value: string; sub: string; icon: React.ReactNode }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-1.5">
        {icon}
        <span className="label">{label}</span>
      </div>
      <div className="num text-2xl font-semibold tracking-tight mt-1.5">{value}</div>
      <div className="text-xs text-muted mt-0.5 truncate">{sub}</div>
    </Card>
  );
}

function StatusLabel({ s }: { s: MasteryStatus }) {
  return <>{STATUS_LABEL[s]}</>;
}
