import clsx from 'clsx';
import { useMemo, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { SubjectId } from '../types';
import { conceptById, subjects } from '../data';
import { buildReport } from '../engine/diagnostic';
import { ChartCard, ChartTooltip, SUBJECT_SLOT, axisProps, useChartTheme } from '../components/charts';
import { DemoLabel, PageHeader, Stat, Card } from '../components/ui';
import { useCortex } from '../store/CortexProvider';
import { pct, shortDate } from '../lib/format';
import { DAY, activityByDay, calibration, findingsOverTime, masteryOverTime, retentionRows } from '../lib/analytics';

const RANGES = [
  { id: 14, label: '14 days' },
  { id: 30, label: '30 days' },
  { id: 90, label: '90 days' },
] as const;

export function Analytics() {
  const { ws, derived } = useCortex();
  const t = useChartTheme();
  const now = derived.now;
  const [range, setRange] = useState<number>(30);
  const [subject, setSubject] = useState<'all' | SubjectId>('all');
  const mySubjects = subjects.filter((s) => ws.profile.subjects.includes(s.id));
  const scope: SubjectId[] = subject === 'all' ? mySubjects.map((s) => s.id) : [subject];
  const shownSubjects = mySubjects.filter((s) => scope.includes(s.id));

  const evidence = useMemo(() => ws.evidence.filter((e) => scope.includes(conceptById[e.conceptId]?.subject) && e.ts >= now - range * DAY), [ws.evidence, scope.join(), range, now]);
  const mastery = useMemo(() => masteryOverTime(ws, range, now, scope), [ws, range, now, scope.join()]);
  const activity = useMemo(() => activityByDay(evidence, range, now), [evidence, range, now]);
  const findings = useMemo(
    () => findingsOverTime(ws.evidence.filter((e) => scope.includes(conceptById[e.conceptId]?.subject)), range, now),
    [ws.evidence, scope.join(), range, now],
  );
  const calib = calibration(evidence);
  const retention = retentionRows(derived.mastery, now, scope).slice(0, 10);
  const diagnostics = ws.diagnostics
    .filter((d) => scope.includes(d.subject))
    .map((d) => {
      const r = buildReport(d.responses);
      return { id: d.id, label: shortDate(d.finishedAt), name: d.focusConcepts.map((c) => conceptById[c]?.title).join(', '), score: d.responses.filter((x) => x.correct).length / Math.max(1, d.responses.length), n: d.responses.length, gaps: r.concepts.filter((c) => c.verdict === 'gap').length };
    });

  const accuracy = evidence.length ? evidence.filter((e) => e.correct).length / evidence.length : null;
  const weekly = useMemo(() => {
    // Accuracy by week, for the line chart (daily accuracy is too noisy).
    const weeks = Math.ceil(range / 7);
    return Array.from({ length: weeks }, (_, i) => {
      const end = now - (weeks - 1 - i) * 7 * DAY;
      const ev = evidence.filter((e) => e.ts > end - 7 * DAY && e.ts <= end);
      return { label: `wk of ${shortDate(end - 6 * DAY)}`, accuracy: ev.length ? ev.filter((e) => e.correct).length / ev.length : null, n: ev.length };
    });
  }, [evidence, range, now]);
  const mastered = mastery.at(-1)?.mastered ?? 0;
  const masteredStart = mastery[0]?.mastered ?? 0;

  const percentAxis = { domain: [0, 1] as [number, number], ticks: [0, 0.25, 0.5, 0.75, 1], tickFormatter: (v: number) => `${Math.round(v * 100)}%` };
  const tooltipPct = <ChartTooltip format={(v) => pct(v)} />;
  const tooltipNum = <ChartTooltip />;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <PageHeader
        title="Analytics"
        description="Everything here is recomputed from your own answer log. Use the table button on any chart for the exact numbers."
        actions={ws.kind === 'demo' ? <DemoLabel /> : undefined}
      />

      <div className="flex flex-wrap items-center gap-2 mt-5" role="group" aria-label="Filters">
        <div className="inline-flex rounded-lg border border-line bg-raised p-0.5">
          {RANGES.map((r) => (
            <button key={r.id} onClick={() => setRange(r.id)} className={clsx('h-7 px-3 rounded-md text-xs', range === r.id ? 'bg-surface text-ink shadow-sm font-medium' : 'text-muted hover:text-ink')} aria-pressed={range === r.id}>
              {r.label}
            </button>
          ))}
        </div>
        <div className="inline-flex rounded-lg border border-line bg-raised p-0.5">
          {[{ id: 'all' as const, title: 'All subjects' }, ...mySubjects].map((s) => (
            <button key={s.id} onClick={() => setSubject(s.id)} className={clsx('h-7 px-3 rounded-md text-xs', subject === s.id ? 'bg-surface text-ink shadow-sm font-medium' : 'text-muted hover:text-ink')} aria-pressed={subject === s.id}>
              {s.title}
            </button>
          ))}
        </div>
      </div>

      <Card className="p-5 mt-4 grid grid-cols-2 md:grid-cols-4 gap-5">
        <Stat label="Answers" value={evidence.length} sub={`in the last ${range} days`} />
        <Stat label="Accuracy" value={accuracy === null ? '—' : pct(accuracy)} sub="all sources" />
        <Stat label="Concepts mastered" value={mastered} sub={mastered - masteredStart > 0 ? `+${mastered - masteredStart} in this range` : 'no change in range'} />
        <Stat label="Diagnostics" value={diagnostics.length} sub={diagnostics.length ? `last ${diagnostics.at(-1)!.label}` : 'none yet'} />
      </Card>

      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        <ChartCard
          title="Mastery estimate over time"
          description="Average estimate per subject at the end of each day."
          legend={shownSubjects.length > 1 ? shownSubjects.map((s) => ({ label: s.title, color: t[SUBJECT_SLOT[s.id]] })) : undefined}
          empty={ws.evidence.length ? false : 'No answers yet.'}
          table={{ columns: ['Day', ...shownSubjects.map((s) => s.title), 'Mastered'], rows: mastery.map((p) => [p.label, ...shownSubjects.map((s) => pct(p[s.id])), p.mastered]) }}
        >
          <div className="h-[220px]">
            <ResponsiveContainer>
              <LineChart data={mastery} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke={t.grid} vertical={false} />
                <XAxis dataKey="label" {...axisProps(t)} minTickGap={28} />
                <YAxis {...percentAxis} {...axisProps(t)} />
                <Tooltip content={tooltipPct} cursor={{ stroke: t.axis, strokeDasharray: '3 3' }} />
                {shownSubjects.map((s) => (
                  <Line key={s.id} type="monotone" dataKey={s.id} name={s.title} stroke={t[SUBJECT_SLOT[s.id]]} strokeWidth={2} dot={false} activeDot={{ r: 4, stroke: t.surface, strokeWidth: 2 }} isAnimationActive={false} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Activity by source"
          description="Questions answered each day, split by where they came from."
          legend={[
            { label: 'Diagnostic', color: t.s3 },
            { label: 'Practice', color: t.s1 },
            { label: 'Lesson', color: t.s2 },
            { label: 'Review', color: t.neutral },
          ]}
          empty={evidence.length ? false : 'No activity in this range.'}
          table={{ columns: ['Day', 'Diagnostic', 'Practice', 'Lesson', 'Review'], rows: activity.filter((a) => a.total).map((a) => [a.label, a.diagnostic, a.practice, a.lesson, a.review]) }}
        >
          <div className="h-[220px]">
            <ResponsiveContainer>
              <BarChart data={activity} margin={{ top: 6, right: 8, left: -24, bottom: 0 }} barCategoryGap="20%">
                <CartesianGrid stroke={t.grid} vertical={false} />
                <XAxis dataKey="label" {...axisProps(t)} minTickGap={28} />
                <YAxis allowDecimals={false} {...axisProps(t)} />
                <Tooltip content={tooltipNum} cursor={{ fill: t.grid, opacity: 0.5 }} />
                <Bar dataKey="diagnostic" name="Diagnostic" stackId="a" fill={t.s3} stroke={t.surface} strokeWidth={1} isAnimationActive={false} />
                <Bar dataKey="practice" name="Practice" stackId="a" fill={t.s1} stroke={t.surface} strokeWidth={1} isAnimationActive={false} />
                <Bar dataKey="lesson" name="Lesson" stackId="a" fill={t.s2} stroke={t.surface} strokeWidth={1} isAnimationActive={false} />
                <Bar dataKey="review" name="Review" stackId="a" fill={t.neutral} stroke={t.surface} strokeWidth={1} radius={[3, 3, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Misconception patterns over time"
          description="How many patterns were in each state on each day. Single slips that never repeat stay “single”; recurring ones should move to resolving and resolved."
          legend={[
            { label: 'Single (possible slip)', color: t.warn },
            { label: 'Recurring', color: t.bad },
            { label: 'Resolving', color: t.s1 },
            { label: 'Resolved', color: t.good },
          ]}
          empty={findings.some((f) => f.single + f.recurring + f.resolving + f.resolved) ? false : 'No misconception-linked answers yet.'}
          table={{ columns: ['Day', 'Single', 'Recurring', 'Resolving', 'Resolved'], rows: findings.map((f) => [f.label, f.single, f.recurring, f.resolving, f.resolved]) }}
        >
          <div className="h-[220px]">
            <ResponsiveContainer>
              <AreaChart data={findings} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid stroke={t.grid} vertical={false} />
                <XAxis dataKey="label" {...axisProps(t)} minTickGap={28} />
                <YAxis allowDecimals={false} {...axisProps(t)} />
                <Tooltip content={tooltipNum} cursor={{ stroke: t.axis, strokeDasharray: '3 3' }} />
                <Area type="stepAfter" dataKey="resolved" name="Resolved" stackId="f" stroke={t.good} fill={t.good} fillOpacity={0.35} strokeWidth={1.5} isAnimationActive={false} />
                <Area type="stepAfter" dataKey="resolving" name="Resolving" stackId="f" stroke={t.s1} fill={t.s1} fillOpacity={0.35} strokeWidth={1.5} isAnimationActive={false} />
                <Area type="stepAfter" dataKey="single" name="Single" stackId="f" stroke={t.warn} fill={t.warn} fillOpacity={0.35} strokeWidth={1.5} isAnimationActive={false} />
                <Area type="stepAfter" dataKey="recurring" name="Recurring" stackId="f" stroke={t.bad} fill={t.bad} fillOpacity={0.35} strokeWidth={1.5} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Practice accuracy by week"
          description="Share of answers that were correct, per week. Weeks with no answers are left as gaps."
          empty={evidence.length ? false : 'No answers in this range.'}
          table={{ columns: ['Week', 'Accuracy', 'Answers'], rows: weekly.map((w) => [w.label, w.accuracy === null ? '—' : pct(w.accuracy), w.n]) }}
        >
          <div className="h-[220px]">
            <ResponsiveContainer>
              <LineChart data={weekly} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke={t.grid} vertical={false} />
                <XAxis dataKey="label" {...axisProps(t)} minTickGap={20} />
                <YAxis {...percentAxis} {...axisProps(t)} />
                <Tooltip content={tooltipPct} cursor={{ stroke: t.axis, strokeDasharray: '3 3' }} />
                <Line type="monotone" dataKey="accuracy" name="Accuracy" stroke={t.s1} strokeWidth={2} dot={{ r: 4, fill: t.s1, stroke: t.surface, strokeWidth: 2 }} connectNulls={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Confidence vs. accuracy"
          description="If “sure” answers are right far more often than guesses, your confidence is well calibrated. A tall “sure” bar that is often wrong is worth noticing."
          empty={evidence.length ? false : 'No answers in this range.'}
          table={{ columns: ['Confidence', 'Accuracy', 'Answers'], rows: calib.map((c) => [c.name, c.accuracy === null ? '—' : pct(c.accuracy), c.count]) }}
        >
          <div className="h-[220px]">
            <ResponsiveContainer>
              <BarChart data={calib} margin={{ top: 6, right: 8, left: -18, bottom: 0 }} barCategoryGap="35%">
                <CartesianGrid stroke={t.grid} vertical={false} />
                <XAxis dataKey="name" {...axisProps(t)} />
                <YAxis {...percentAxis} {...axisProps(t)} />
                <Tooltip content={<ChartTooltip format={(v) => pct(v)} />} cursor={{ fill: t.grid, opacity: 0.5 }} />
                <Bar dataKey="accuracy" name="Accuracy" fill={t.s1} radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-3 text-center text-2xs text-faint mt-1">
            {calib.map((c) => (
              <span key={c.level}>n = {c.count}</span>
            ))}
          </div>
        </ChartCard>

        <ChartCard
          title="Estimated retention"
          description="Predicted chance of still remembering each practiced concept today, from a simple forgetting curve. Below 70% marks a concept for review."
          empty={retention.length ? false : 'Practice a concept to start tracking retention.'}
          table={{ columns: ['Concept', 'Retention', 'Days since', 'Stability (days)'], rows: retention.map((r) => [r.title, pct(r.retention), r.daysSince, r.stability]) }}
        >
          <div className="h-[260px]">
            <ResponsiveContainer>
              <BarChart data={retention} layout="vertical" margin={{ top: 0, right: 12, left: 8, bottom: 0 }} barCategoryGap="25%">
                <CartesianGrid stroke={t.grid} horizontal={false} />
                <XAxis type="number" {...percentAxis} {...axisProps(t)} />
                <YAxis type="category" dataKey="title" width={130} {...axisProps(t)} />
                <ReferenceLine x={0.7} stroke={t.warn} strokeDasharray="4 3" label={{ value: 'review', fill: t.text, fontSize: 10, position: 'top' }} />
                <Tooltip content={<ChartTooltip format={(v) => pct(v)} />} cursor={{ fill: t.grid, opacity: 0.5 }} />
                <Bar dataKey="retention" name="Retention" fill={t.s2} radius={[0, 4, 4, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          className="lg:col-span-2"
          title="Diagnostic history"
          description="Score on each adaptive diagnostic. Because diagnostics adapt (they drill into prerequisites after a miss), scores are not directly comparable across runs — the concept verdicts matter more."
          empty={diagnostics.length ? false : 'No diagnostics in this subject yet.'}
          table={{ columns: ['Date', 'Focus', 'Items', 'Score', 'Gaps found'], rows: diagnostics.map((d) => [d.label, d.name, d.n, pct(d.score), d.gaps]) }}
        >
          <div className="h-[200px]">
            <ResponsiveContainer>
              <BarChart data={diagnostics} margin={{ top: 6, right: 8, left: -18, bottom: 0 }} barCategoryGap="40%">
                <CartesianGrid stroke={t.grid} vertical={false} />
                <XAxis dataKey="label" {...axisProps(t)} />
                <YAxis {...percentAxis} {...axisProps(t)} />
                <Tooltip
                  content={({ active, payload }) =>
                    active && payload?.[0] ? (
                      <div className="rounded-lg border border-line bg-surface shadow-pop px-3 py-2 text-xs max-w-[240px]">
                        <div className="text-ink font-medium">{(payload[0].payload as (typeof diagnostics)[number]).name}</div>
                        <div className="text-muted mt-1">
                          Score {pct((payload[0].payload as (typeof diagnostics)[number]).score)} · {(payload[0].payload as (typeof diagnostics)[number]).n} items · {(payload[0].payload as (typeof diagnostics)[number]).gaps} gaps
                        </div>
                      </div>
                    ) : null
                  }
                  cursor={{ fill: t.grid, opacity: 0.5 }}
                />
                <Bar dataKey="score" name="Score" fill={t.s3} radius={[4, 4, 0, 0]} maxBarSize={48} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
      <p className="text-2xs text-faint mt-6 leading-relaxed max-w-3xl">
        These charts describe your activity in this app. The mastery estimates come from a transparent statistical model (see Settings → How mastery works); they are useful for deciding what to study next, not a validated measure of ability.
      </p>
    </div>
  );
}
