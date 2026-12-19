import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, BookOpen, ChevronRight, Crosshair, FlaskConical, Route as RouteIcon, Search, Stethoscope, Target, X } from 'lucide-react';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Background, BackgroundVariant, Controls, Handle, MarkerType, MiniMap, Position, ReactFlow, ReactFlowProvider, useNodesInitialized, useReactFlow, type Edge, type Node, type NodeProps } from '@xyflow/react';
import type { Concept, MasteryRecord, MasteryStatus, SubjectId } from '../types';
import { conceptById, concepts, misconceptions, questionsByConcept, subjects, subjectById } from '../data';
import { ancestors, dependents, descendants, layeredLayout } from '../engine/graph';
import { STATUS_LABEL } from '../engine/mastery';
import { DIAGNOSTIC_PRESETS } from '../engine/diagnostic';
import { FindingBadge, MasteryBar, StatusBadge, StatusDot } from '../components/ui';
import { useCortex } from '../store/CortexProvider';
import { href, navigate, useRoute } from '../lib/router';
import { pct, relTime } from '../lib/format';
import { STATUS_ORDER, statusRgb } from '../lib/status';

type NodeData = {
  concept: Concept;
  record: MasteryRecord & { lower: number };
  dim: boolean;
  role: 'none' | 'selected' | 'prereq' | 'dependent' | 'weak-prereq';
  pathIndex?: number;
};

const ConceptNode = memo(function ConceptNode({ data }: NodeProps<Node<NodeData>>) {
  const { concept, record, dim, role, pathIndex } = data;
  const color = statusRgb(record.status);
  return (
    <div
      className={clsx(
        'w-[200px] rounded-lg border bg-surface px-3 py-2.5 transition-all duration-200 cursor-pointer',
        dim ? 'opacity-25' : 'opacity-100',
        role === 'selected' && 'ring-2 ring-accent shadow-pop',
        role === 'weak-prereq' && 'ring-2 ring-rose/70',
        role === 'prereq' && 'ring-1 ring-accent/60',
        role === 'dependent' && 'ring-1 ring-teal/60',
      )}
      style={{ borderColor: role === 'none' ? 'rgb(var(--line))' : undefined }}
    >
      <Handle type="target" position={Position.Left} />
      <div className="flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full" style={{ background: subjectById[concept.subject].color }} />
        <span className="text-[10px] uppercase tracking-wider text-faint truncate flex-1">{subjectById[concept.subject].title.split(' ')[0]}</span>
        {pathIndex !== undefined && <span className="num text-[10px] font-semibold rounded bg-accent text-white px-1.5 h-4 grid place-items-center">#{pathIndex + 1}</span>}
        {record.status === 'misconception' && <AlertTriangle size={11} className="text-rose" />}
      </div>
      <div className="text-[13px] font-medium text-ink mt-1 leading-tight truncate" title={concept.title}>
        {concept.title}
      </div>
      <div className="flex items-center gap-2 mt-2">
        <div className="h-1 flex-1 rounded-full bg-raised overflow-hidden">
          <div className="h-full rounded-full" style={{ width: `${record.evidenceCount ? record.p * 100 : 0}%`, background: color }} />
        </div>
        <span className="text-[10px] font-medium" style={{ color }}>
          {STATUS_LABEL[record.status]}
        </span>
      </div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
});

const nodeTypes = { concept: ConceptNode };

export function KnowledgeMap() {
  return (
    <ReactFlowProvider>
      <MapInner />
    </ReactFlowProvider>
  );
}

function MapInner() {
  const { ws, derived } = useCortex();
  const route = useRoute();
  const rf = useReactFlow();
  const selected = route.params.get('concept');
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<SubjectId[]>([]);
  const [statusFilter, setStatusFilter] = useState<MasteryStatus[]>([]);
  const [showPath, setShowPath] = useState(true);

  const positions = useMemo(() => layeredLayout(conceptById), []);
  const pathOrder = useMemo(() => {
    const m = new Map<string, number>();
    ws.path?.items.filter((i) => i.status !== 'done').forEach((i, idx) => m.set(i.conceptId, idx));
    return m;
  }, [ws.path]);

  const select = useCallback((id: string | null) => navigate('map', id ? { concept: id } : {}), []);

  const prereqSet = useMemo(() => new Set(selected ? ancestors(selected, conceptById) : []), [selected]);
  const depSet = useMemo(() => new Set(selected ? descendants(selected, conceptById) : []), [selected]);

  const matches = useCallback(
    (c: Concept) => {
      const q = query.trim().toLowerCase();
      const r = derived.mastery[c.id];
      if (q && !`${c.title} ${c.summary}`.toLowerCase().includes(q)) return false;
      if (subjectFilter.length && !subjectFilter.includes(c.subject)) return false;
      if (statusFilter.length && !statusFilter.includes(r.status)) return false;
      return true;
    },
    [query, subjectFilter, statusFilter, derived.mastery],
  );

  const nodes = useMemo<Node<NodeData>[]>(
    () =>
      concepts.map((c) => {
        const record = derived.mastery[c.id];
        let role: NodeData['role'] = 'none';
        if (c.id === selected) role = 'selected';
        else if (prereqSet.has(c.id)) role = record.effective < 0.6 ? 'weak-prereq' : 'prereq';
        else if (depSet.has(c.id)) role = 'dependent';
        const inFocus = !selected || role !== 'none';
        return {
          id: c.id,
          type: 'concept',
          position: positions[c.id],
          data: { concept: c, record, role, dim: !matches(c) || (!!selected && !inFocus && !query), pathIndex: showPath ? pathOrder.get(c.id) : undefined },
          selected: c.id === selected,
        };
      }),
    [derived.mastery, selected, prereqSet, depSet, positions, matches, showPath, pathOrder, query],
  );

  const edges = useMemo<Edge[]>(
    () =>
      concepts.flatMap((c) =>
        c.prerequisites.map((p) => {
          const onTrace = !!selected && (c.id === selected || prereqSet.has(c.id)) && (p === selected || prereqSet.has(p));
          const onDep = !!selected && (p === selected || depSet.has(p)) && depSet.has(c.id);
          const weak = onTrace && derived.mastery[p].effective < 0.6;
          const stroke = weak ? 'rgb(var(--rose))' : onTrace ? 'rgb(var(--accent))' : onDep ? 'rgb(var(--teal))' : 'rgb(var(--line))';
          return {
            id: `${p}->${c.id}`,
            source: p,
            target: c.id,
            animated: weak,
            style: { stroke, strokeWidth: onTrace || onDep ? 2 : 1.25, opacity: selected && !onTrace && !onDep ? 0.35 : 1 },
            markerEnd: { type: MarkerType.ArrowClosed, color: stroke, width: 14, height: 14 },
          };
        }),
      ),
    [selected, prereqSet, depSet, derived.mastery],
  );

  // Center on the selected concept and its prerequisite trail.
  const initialized = useNodesInitialized();
  useEffect(() => {
    const t = setTimeout(() => {
      if (!selected || !positions[selected]) return void rf.fitView({ duration: 400, padding: 0.1 });
      // Fit the concept with two levels of prerequisites so labels stay readable.
      const lvl1 = conceptById[selected].prerequisites;
      const lvl2 = lvl1.flatMap((p) => conceptById[p].prerequisites);
      const ids = [...new Set([selected, ...lvl1, ...lvl2])];
      void rf.fitView({ nodes: ids.map((id) => ({ id })), duration: 450, padding: 0.15, maxZoom: 1.1 });
    }, 200);
    return () => clearTimeout(t);
  }, [selected, positions, rf, initialized]);

  const onSearchEnter = () => {
    const hit = concepts.find((c) => matches(c));
    if (hit) select(hit.id);
  };

  const counts = useMemo(() => {
    const m: Partial<Record<MasteryStatus, number>> = {};
    for (const r of Object.values(derived.mastery)) m[r.status] = (m[r.status] ?? 0) + 1;
    return m;
  }, [derived.mastery]);

  return (
    <div className="h-full flex flex-col">
      <div className="border-b border-line bg-surface px-4 py-2.5 flex items-center gap-2 overflow-x-auto whitespace-nowrap">
        <div className="relative shrink-0">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
          <input className="input !h-8 !w-48 pl-8" placeholder="Find a concept…" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && onSearchEnter()} aria-label="Find a concept" />
        </div>
        <div className="h-5 w-px bg-line mx-1" />
        {subjects.map((s) => {
          const on = subjectFilter.includes(s.id);
          return (
            <button key={s.id} onClick={() => setSubjectFilter(on ? subjectFilter.filter((x) => x !== s.id) : [...subjectFilter, s.id])} className={clsx('chip cursor-pointer !h-7', on && '!border-accent/60 !text-ink !bg-accent/10')} aria-pressed={on}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.color }} />
              {s.title.split(' ')[0]}
            </button>
          );
        })}
        <div className="h-5 w-px bg-line mx-1" />
        {STATUS_ORDER.map((st) => {
          const on = statusFilter.includes(st);
          return (
            <button key={st} onClick={() => setStatusFilter(on ? statusFilter.filter((x) => x !== st) : [...statusFilter, st])} className={clsx('chip cursor-pointer !h-7', on && '!border-accent/60 !text-ink !bg-accent/10')} aria-pressed={on}>
              <StatusDot status={st} size={7} />
              {STATUS_LABEL[st]}
              <span className="num text-faint">{counts[st] ?? 0}</span>
            </button>
          );
        })}
        <div className="flex-1" />
        <label className="flex items-center gap-2 text-xs text-muted cursor-pointer shrink-0" title="Number concepts by their position in your learning path">
          <input type="checkbox" checked={showPath} onChange={(e) => setShowPath(e.target.checked)} className="accent-[rgb(var(--accent))]" />
          Path order
        </label>
        <button className="btn-ghost btn-sm" onClick={() => rf.fitView({ duration: 400, padding: 0.1 })}>
          <Crosshair size={13} /> Fit
        </button>
      </div>

      <div className="flex-1 flex min-h-0 relative">
        <div className="flex-1 min-w-0" aria-label="Concept graph. Use the search box or the list in the curriculum library for keyboard access.">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodeClick={(_, n) => select(n.id)}
            onPaneClick={() => selected && select(null)}
            nodesDraggable={false}
            nodesConnectable={false}
            minZoom={0.2}
            maxZoom={1.6}
          >
            <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="rgb(var(--line))" />
            <Controls showInteractive={false} position="bottom-left" />
            <MiniMap pannable zoomable className="max-md:!hidden" style={{ width: 150, height: 96 }} nodeColor={(n) => statusRgb((n.data as NodeData).record.status, 0.9)} maskColor="rgb(var(--bg) / 0.6)" position="bottom-right" />
          </ReactFlow>
          <div className="absolute top-3 left-3 card px-3 py-2 text-2xs text-muted flex items-center gap-3 pointer-events-none">
            <span className="flex items-center gap-1.5">
              <span className="w-4 h-0.5 bg-accent" /> prerequisite trail
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 h-0.5 bg-rose" /> weak prerequisite
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 h-0.5 bg-teal" /> unlocks next
            </span>
          </div>
        </div>
        <AnimatePresence>{selected && conceptById[selected] && <ConceptPanel key={selected} id={selected} onClose={() => select(null)} onSelect={select} />}</AnimatePresence>
      </div>
    </div>
  );
}

function ConceptPanel({ id, onClose, onSelect }: { id: string; onClose: () => void; onSelect: (id: string) => void }) {
  const { ws, derived } = useCortex();
  const c = conceptById[id];
  const r = derived.mastery[id];
  const prereqs = c.prerequisites;
  const deps = dependents(id, conceptById);
  const evidence = ws.evidence.filter((e) => e.conceptId === id).sort((a, b) => b.ts - a.ts);
  const relatedMis = misconceptions.filter((m) => m.conceptId === id);
  const weakPrereqs = ancestors(id, conceptById).filter((a) => derived.mastery[a].effective < 0.6);
  const findings = derived.findings.filter((f) => f.conceptId === id && f.status !== 'resolved');
  const example = questionsByConcept[id]?.[0];
  const preset = DIAGNOSTIC_PRESETS.find((p) => p.focus.includes(id));

  const whyHard: string[] = [];
  if (weakPrereqs.length) whyHard.push(`It builds on ${weakPrereqs.slice(0, 3).map((w) => `${conceptById[w].title} (${pct(derived.mastery[w].effective)})`).join(', ')}${weakPrereqs.length > 3 ? ' and more' : ''}, which ${weakPrereqs.length > 1 ? 'are' : 'is'} not yet secure for you.`);
  for (const f of findings) whyHard.push(`A pattern was noticed here: “${misconceptions.find((m) => m.id === f.misconceptionId)?.name}” (${f.occurrences.length} of ${f.opportunities} opportunities).`);
  if (r.status === 'needs-review') whyHard.push(`You last practiced this ${relTime(r.lastTs!)}; memory fades without review.`);
  if (r.evidenceCount > 0 && r.evidenceCount < 4) whyHard.push(`Only ${r.evidenceCount} answer${r.evidenceCount > 1 ? 's' : ''} so far, so the estimate is still uncertain.`);
  whyHard.push(c.difficultyNotes);

  return (
    <motion.aside
      initial={{ x: 24, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 24, opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="w-[360px] max-w-[90vw] shrink-0 border-l border-line bg-surface overflow-y-auto page-scroll max-md:absolute max-md:inset-y-0 max-md:right-0 max-md:z-20 max-md:shadow-pop"
      aria-label={`${c.title} details`}
    >
      <div className="sticky top-0 bg-surface z-10 border-b border-line px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 label">
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: subjectById[c.subject].color }} />
              {subjectById[c.subject].title}
            </div>
            <h2 className="text-base font-semibold mt-1">{c.title}</h2>
          </div>
          <button className="btn-ghost btn-sm !px-1.5" onClick={onClose} aria-label="Close panel">
            <X size={15} />
          </button>
        </div>
        <div className="flex items-center gap-2 mt-3">
          <StatusBadge status={r.status} />
          <span className="text-2xs text-faint">{r.evidenceCount} answers</span>
        </div>
        <div className="mt-3">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-muted">Mastery estimate</span>
            <span className="num text-sm font-semibold">{r.evidenceCount ? pct(r.p) : '—'}</span>
          </div>
          <MasteryBar value={r.p} lower={r.lower} status={r.status} className="mt-1.5" />
          {r.evidenceCount > 0 && (
            <p className="text-2xs text-faint mt-1.5">
              Likely range {pct(r.lower)}–{pct(Math.min(1, r.p + (r.p - r.lower)))} · retention-adjusted {pct(r.effective)}
            </p>
          )}
        </div>
        <div className="grid grid-cols-3 gap-1.5 mt-4">
          <a className="btn-primary btn-sm" href={href('studio', { concept: id })}>
            <BookOpen size={13} /> Lesson
          </a>
          <a className="btn-secondary btn-sm" href={href('practice', { mode: 'targeted', concept: id })}>
            <Target size={13} /> Practice
          </a>
          <a className="btn-secondary btn-sm" href={preset ? href('diagnostics', { preset: preset.id }) : href('diagnostics')}>
            <Stethoscope size={13} /> Check
          </a>
        </div>
      </div>

      <div className="px-5 py-4 space-y-6">
        <section>
          <h3 className="label mb-2">Why this may be difficult for you</h3>
          <ul className="space-y-1.5">
            {whyHard.map((w, i) => (
              <li key={i} className="text-xs text-muted leading-relaxed flex gap-2">
                <ChevronRight size={12} className="text-accent mt-0.5 shrink-0" />
                {w}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3 className="label mb-2">Explanation</h3>
          <div className="prose-cx">
            {c.explanation.split('\n\n').map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </section>

        <section>
          <h3 className="label mb-2">Prerequisites</h3>
          {prereqs.length === 0 ? (
            <p className="text-xs text-muted">None — this is a foundation concept.</p>
          ) : (
            <ul className="space-y-1">
              {prereqs.map((p) => (
                <li key={p}>
                  <button onClick={() => onSelect(p)} className="w-full flex items-center gap-2 px-2 py-1.5 -mx-2 rounded-md hover:bg-raised text-left">
                    <StatusDot status={derived.mastery[p].status} />
                    <span className="flex-1 text-[13px]">{conceptById[p].title}</span>
                    <span className="num text-2xs text-faint">{derived.mastery[p].evidenceCount ? pct(derived.mastery[p].p) : '—'}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {deps.length > 0 && (
            <>
              <h3 className="label mt-4 mb-2">Unlocks</h3>
              <div className="flex flex-wrap gap-1.5">
                {deps.map((d) => (
                  <button key={d} onClick={() => onSelect(d)} className="chip cursor-pointer hover:!text-ink">
                    <StatusDot status={derived.mastery[d].status} size={6} />
                    {conceptById[d].title}
                  </button>
                ))}
              </div>
            </>
          )}
        </section>

        <section>
          <h3 className="label mb-2">Assessment evidence</h3>
          {evidence.length === 0 ? (
            <p className="text-xs text-muted">No answers yet. The estimate shown is only your starting prior.</p>
          ) : (
            <>
              <div className="flex gap-1 flex-wrap mb-2" aria-label="Recent answers, newest first">
                {evidence.slice(0, 24).map((e) => (
                  <span key={e.id} title={`${e.correct ? 'Correct' : 'Incorrect'} · ${e.source} · ${relTime(e.ts)}`} className={clsx('w-3 h-3 rounded-sm', e.correct ? 'bg-teal/80' : e.misconceptionId ? 'bg-rose' : 'bg-rose/50')} />
                ))}
              </div>
              <ul className="space-y-1 text-2xs text-muted font-mono">
                {r.trace.slice(-4).reverse().map((t, i) => (
                  <li key={i} className="leading-relaxed">
                    {t}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section>
          <h3 className="label mb-2">Common misconceptions</h3>
          {relatedMis.length === 0 ? (
            <p className="text-xs text-muted">None catalogued for this concept yet.</p>
          ) : (
            <ul className="space-y-2">
              {relatedMis.map((m) => {
                const f = derived.findings.find((x) => x.misconceptionId === m.id);
                return (
                  <li key={m.id}>
                    <a href={href('lab', { m: m.id })} className="block rounded-lg border border-line p-3 hover:border-faint/50">
                      <div className="flex items-center gap-2">
                        <FlaskConical size={13} className="text-faint" />
                        <span className="text-[13px] font-medium flex-1">{m.name}</span>
                        {f && <FindingBadge status={f.status} />}
                      </div>
                      <p className="text-xs text-muted mt-1 leading-relaxed">{m.description}</p>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section>
          <h3 className="label mb-2">Recommended activities</h3>
          <ul className="space-y-1.5 text-xs">
            {weakPrereqs.length > 0 && (
              <li>
                <a className="flex items-center gap-2 text-accent hover:underline" href={href('studio', { concept: weakPrereqs[weakPrereqs.length - 1] })}>
                  <RouteIcon size={12} /> Strengthen {conceptById[weakPrereqs[weakPrereqs.length - 1]].title} first
                </a>
              </li>
            )}
            {findings[0] && (
              <li>
                <a className="flex items-center gap-2 text-accent hover:underline" href={href('practice', { mode: 'misconception', m: findings[0].misconceptionId })}>
                  <FlaskConical size={12} /> Misconception correction practice
                </a>
              </li>
            )}
            <li>
              <a className="flex items-center gap-2 text-accent hover:underline" href={href('studio', { concept: id })}>
                <BookOpen size={12} /> Guided lesson ({c.estMinutes} min){c.visualization ? ' with interactive visual' : ''}
              </a>
            </li>
            <li>
              <a className="flex items-center gap-2 text-accent hover:underline" href={href('practice', { mode: 'targeted', concept: id })}>
                <Target size={12} /> Adaptive practice at your level
              </a>
            </li>
          </ul>
        </section>

        {example && (
          <section>
            <h3 className="label mb-2">Example question</h3>
            <div className="rounded-lg border border-line bg-raised/40 p-3">
              <p className="text-sm text-ink/90">{example.prompt}</p>
              <a className="text-xs text-accent hover:underline mt-2 inline-block" href={href('practice', { mode: 'targeted', concept: id })}>
                Try it in the Practice Arena →
              </a>
            </div>
          </section>
        )}
      </div>
    </motion.aside>
  );
}
