import clsx from 'clsx';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp, BookOpen, Check, Clock, FlaskConical, Map as MapIcon, RefreshCw, RotateCcw, SkipForward, Sparkles, Target, Undo2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ActivityKind, LearningPath, PathItem } from '../types';
import { conceptById, misconceptionById } from '../data';
import { canMove, generatePath, moveItem, scheduleDays } from '../engine/path';
import { Card, EmptyState, MasteryBar, PageHeader, StatusBadge } from '../components/ui';
import { useCortex } from '../store/CortexProvider';
import { href, useRoute } from '../lib/router';
import { pct, relTime } from '../lib/format';

const KIND: Record<ActivityKind, { label: string; icon: typeof BookOpen; color: string }> = {
  lesson: { label: 'Lesson', icon: BookOpen, color: 'text-indigo bg-indigo/10' },
  practice: { label: 'Practice', icon: Target, color: 'text-accent bg-accent/10' },
  misconception: { label: 'Misconception repair', icon: FlaskConical, color: 'text-rose bg-rose/10' },
  review: { label: 'Review', icon: RotateCcw, color: 'text-amber bg-amber/10' },
  diagnostic: { label: 'Diagnostic', icon: Sparkles, color: 'text-violet bg-violet/10' },
};

export function activityHref(it: PathItem): string {
  switch (it.kind) {
    case 'lesson':
      return href('studio', { concept: it.conceptId });
    case 'misconception':
      return it.misconceptionId ? href('lab', { m: it.misconceptionId }) : href('practice', { mode: 'misconception', concept: it.conceptId });
    case 'review':
      return href('practice', { mode: 'spaced', concept: it.conceptId });
    case 'diagnostic':
      return href('diagnostics');
    default:
      return href('practice', { mode: 'targeted', concept: it.conceptId });
  }
}

export function LearningPathPage() {
  const route = useRoute();
  const { ws, derived, dispatch } = useCortex();
  const [message, setMessage] = useState<string | null>(null);
  const [preview, setPreview] = useState<LearningPath | null>(null);
  const regenHandled = useRef(false);

  const build = () =>
    generatePath({
      index: conceptById,
      mastery: derived.mastery,
      findings: derived.findings,
      goals: ws.profile.targetConcepts,
      minutesPerDay: ws.profile.minutesPerDay,
      preferredActivities: ws.profile.preferredActivities,
      subjects: ws.profile.subjects,
      now: Date.now(),
    });

  // ?regenerate=1 (guided tour) — rebuild from current evidence once.
  useEffect(() => {
    if (route.params.get('regenerate') === '1' && !regenHandled.current) {
      regenHandled.current = true;
      dispatch({ type: 'SET_PATH', path: build() });
      setMessage('Path regenerated from your latest evidence.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params]);

  const path = ws.path;
  const items = path?.items ?? [];
  const active = items.filter((i) => i.status !== 'skipped');
  const done = items.filter((i) => i.status === 'done').length;
  const totalMin = active.filter((i) => i.status !== 'done').reduce((s, i) => s + i.minutes, 0);
  const days = useMemo(() => {
    const map = new Map<number, PathItem[]>();
    for (const it of items) {
      if (it.status === 'skipped' || it.status === 'done') continue;
      map.set(it.day, [...(map.get(it.day) ?? []), it]);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [items]);
  const finished = items.filter((i) => i.status === 'done' || i.status === 'skipped');

  const update = (next: PathItem[]) => {
    const copy = next.map((i) => ({ ...i }));
    scheduleDays(copy, path?.minutesPerDay ?? ws.profile.minutesPerDay);
    dispatch({ type: 'SET_PATH_ITEMS', items: copy });
  };
  const setStatus = (id: string, status: PathItem['status']) => update(items.map((i) => (i.id === id ? { ...i, status } : i)));
  const move = (id: string, dir: -1 | 1) => {
    const from = items.findIndex((i) => i.id === id);
    // Skip over finished items when moving.
    let to = from + dir;
    while (to >= 0 && to < items.length && (items[to].status === 'done' || items[to].status === 'skipped')) to += dir;
    const check = canMove(items, from, to, conceptById);
    if (!check.ok) {
      setMessage(check.reason ?? 'That move would break prerequisite order.');
      return;
    }
    setMessage(null);
    dispatch({ type: 'SET_PATH_ITEMS', items: moveItem(items, from, to, path?.minutesPerDay ?? ws.profile.minutesPerDay) });
  };

  const regenerate = () => {
    const next = build();
    if (path && path.items.some((i) => i.status === 'accepted' || i.status === 'done')) {
      setPreview(next);
    } else {
      dispatch({ type: 'SET_PATH', path: next });
      setMessage('Path regenerated from your latest evidence.');
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <PageHeader
        title="Learning Path"
        description="A plan generated from the prerequisite graph and your evidence. It starts with the weakest foundations that block your goals, and every step says why it is there."
        actions={
          <>
            <a className="btn-ghost btn-sm" href={href('map', { order: '1' })}>
              <MapIcon size={14} /> See on map
            </a>
            <button className="btn-primary btn-sm" onClick={regenerate}>
              <RefreshCw size={14} /> {path ? 'Regenerate' : 'Generate my path'}
            </button>
          </>
        }
      />

      {message && (
        <div className="mt-4 rounded-lg border border-line bg-raised/60 px-4 py-2.5 text-sm text-muted flex items-center justify-between" role="status">
          {message}
          <button className="btn-ghost btn-sm" onClick={() => setMessage(null)}>
            Dismiss
          </button>
        </div>
      )}

      {preview && (
        <Card className="mt-4 p-4 border-accent/40">
          <p className="text-sm">
            A regenerated path would have <b>{preview.items.length}</b> steps starting with <b>{conceptById[preview.items[0]?.conceptId]?.title ?? '—'}</b>. Your accepted and completed steps will be replaced.
          </p>
          <div className="flex gap-2 mt-3">
            <button
              className="btn-primary btn-sm"
              onClick={() => {
                dispatch({ type: 'SET_PATH', path: preview });
                setPreview(null);
                setMessage('Path regenerated from your latest evidence.');
              }}
            >
              Replace path
            </button>
            <button className="btn-ghost btn-sm" onClick={() => setPreview(null)}>
              Keep current
            </button>
          </div>
        </Card>
      )}

      {!path ? (
        <Card className="mt-6">
          <EmptyState
            icon={<Sparkles size={18} />}
            title="No path yet"
            body={ws.evidence.length ? 'Generate a path from your current evidence.' : 'A diagnostic gives the generator much better information. You can also generate a path from your onboarding goals alone.'}
            action={
              <div className="flex gap-2">
                <button className="btn-primary btn-sm" onClick={regenerate}>
                  Generate my path
                </button>
                {!ws.evidence.length && (
                  <a className="btn-secondary btn-sm" href={href('diagnostics')}>
                    Take a diagnostic first
                  </a>
                )}
              </div>
            }
          />
        </Card>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6 mt-6">
          <div className="lg:col-span-2 space-y-6">
            {days.length === 0 && (
              <Card>
                <EmptyState icon={<Check size={18} />} title="Path complete" body="Every step is done or skipped. Regenerate to get the next set of recommendations." />
              </Card>
            )}
            {days.map(([day, list], di) => (
              <section key={day} aria-label={`Day ${di + 1}`}>
                <div className="flex items-baseline justify-between mb-2">
                  <h2 className="text-sm font-semibold">{di === 0 ? 'Today' : di === 1 ? 'Tomorrow' : `Day ${di + 1}`}</h2>
                  <span className="text-2xs text-faint num">{list.reduce((s, i) => s + i.minutes, 0)} min</span>
                </div>
                <div className="space-y-2">
                  {list.map((it) => (
                    <PathCard key={it.id} it={it} index={items.indexOf(it)} onMove={move} onStatus={setStatus} first={items.indexOf(it) === items.findIndex((x) => x.status !== 'done' && x.status !== 'skipped')} />
                  ))}
                </div>
              </section>
            ))}
            {finished.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold mb-2 text-muted">Finished & skipped</h2>
                <div className="space-y-1.5">
                  {finished.map((it) => (
                    <div key={it.id} className="flex items-center gap-3 px-4 h-10 rounded-lg border border-line text-sm">
                      {it.status === 'done' ? <Check size={14} className="text-teal" /> : <SkipForward size={14} className="text-faint" />}
                      <span className={clsx('flex-1 truncate', it.status === 'skipped' && 'text-faint line-through')}>
                        {KIND[it.kind].label} · {conceptById[it.conceptId].title}
                      </span>
                      <button className="btn-ghost btn-sm" onClick={() => setStatus(it.id, 'pending')}>
                        <Undo2 size={13} /> Restore
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          <div className="space-y-4">
            <Card className="p-5">
              <h3 className="label mb-3">Progress</h3>
              <div className="flex items-baseline gap-2">
                <span className="num text-2xl font-semibold">{done}</span>
                <span className="text-sm text-muted">of {active.length} steps done</span>
              </div>
              <div className="h-1.5 rounded-full bg-raised mt-3 overflow-hidden">
                <motion.div className="h-full bg-teal" initial={false} animate={{ width: `${active.length ? (done / active.length) * 100 : 0}%` }} />
              </div>
              <p className="text-xs text-muted mt-3 flex items-center gap-1.5">
                <Clock size={12} /> About {totalMin} min left at {path.minutesPerDay} min/day
              </p>
              <p className="text-2xs text-faint mt-1">Generated {relTime(path.generatedAt)}</p>
            </Card>
            <Card className="p-5">
              <h3 className="label mb-3">Aiming at</h3>
              <div className="space-y-2.5">
                {path.targets.map((t) => (
                  <a key={t} href={href('map', { concept: t })} className="block group">
                    <div className="flex items-center justify-between text-sm">
                      <span className="group-hover:text-accent">{conceptById[t]?.title}</span>
                      <StatusBadge status={derived.mastery[t].status} />
                    </div>
                    <MasteryBar value={derived.mastery[t].p} status={derived.mastery[t].status} className="mt-1" />
                  </a>
                ))}
              </div>
            </Card>
            <Card className="p-5 text-xs text-muted leading-relaxed space-y-2">
              <h3 className="label">How this path is built</h3>
              <p>1. Targets: your unmastered goals, recurring misconceptions, and concepts that have faded.</p>
              <p>2. Every prerequisite under a target with an estimate below 60% is pulled in.</p>
              <p>3. Steps are ordered by how much they unblock and how weak they are — but never before their own prerequisites. Reordering is allowed only where it keeps that rule.</p>
              <p>4. Steps are packed into days using your daily minutes ({ws.profile.minutesPerDay}). Change this in Settings.</p>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

function PathCard({ it, index, onMove, onStatus, first }: { it: PathItem; index: number; onMove: (id: string, d: -1 | 1) => void; onStatus: (id: string, s: PathItem['status']) => void; first: boolean }) {
  const { derived } = useCortex();
  const c = conceptById[it.conceptId];
  const K = KIND[it.kind];
  const rec = derived.mastery[it.conceptId];
  return (
    <Card className={clsx('p-4', first && 'border-accent/40 ring-1 ring-accent/20')}>
      <div className="flex gap-3">
        <div className={clsx('w-9 h-9 rounded-lg grid place-items-center shrink-0', K.color)}>
          <K.icon size={16} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-2xs text-faint num">#{index + 1}</span>
            <span className="text-sm font-medium">{c.title}</span>
            <span className="chip !h-5">{K.label}</span>
            <span className="text-2xs text-faint num">{it.minutes} min</span>
            {it.status === 'accepted' && <span className="chip !h-5 !text-teal !border-teal/40">Accepted</span>}
          </div>
          {it.misconceptionId && <p className="text-xs text-rose mt-1">Targets: {misconceptionById[it.misconceptionId]?.name}</p>}
          <ul className="mt-2 space-y-1">
            {it.reasons.map((r) => (
              <li key={r} className="text-xs text-muted leading-relaxed flex gap-1.5">
                <span className="text-faint">why:</span> {r}
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2 mt-3">
            <span className="text-2xs text-faint">Now {pct(rec.effective)}</span>
            <MasteryBar value={rec.effective} status={rec.status} className="max-w-[140px]" />
          </div>
          <div className="flex flex-wrap items-center gap-1.5 mt-3">
            <a className="btn-primary btn-sm" href={activityHref(it)}>
              Start
            </a>
            {it.status === 'pending' && (
              <button className="btn-secondary btn-sm" onClick={() => onStatus(it.id, 'accepted')}>
                Accept
              </button>
            )}
            <button className="btn-ghost btn-sm" onClick={() => onStatus(it.id, 'done')}>
              <Check size={13} /> Mark done
            </button>
            <button className="btn-ghost btn-sm" onClick={() => onStatus(it.id, 'skipped')}>
              <SkipForward size={13} /> Skip
            </button>
            <div className="flex-1" />
            <button className="btn-ghost btn-sm !px-1.5" onClick={() => onMove(it.id, -1)} aria-label={`Move ${c.title} earlier`}>
              <ArrowUp size={14} />
            </button>
            <button className="btn-ghost btn-sm !px-1.5" onClick={() => onMove(it.id, 1)} aria-label={`Move ${c.title} later`}>
              <ArrowDown size={14} />
            </button>
          </div>
        </div>
      </div>
    </Card>
  );
}

export { KIND as PATH_KIND };
