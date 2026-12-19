import clsx from 'clsx';
import { BookOpen, Boxes, ChevronDown, ChevronRight, FileCode2, FlaskConical, Map as MapIcon, Search, Shapes } from 'lucide-react';
import { useState } from 'react';
import type { SubjectId, VizId } from '../types';
import { concepts, conceptById, misconceptions, questions, questionsByConcept, subjects } from '../data';
import { depthMap } from '../engine/graph';
import { Card, PageHeader, StatusBadge, Tabs } from '../components/ui';
import { Visualization, VIZ } from '../components/viz';
import { useCortex } from '../store/CortexProvider';
import { href, navigate, useRoute } from '../lib/router';

type View = 'curriculum' | 'visualizations' | 'extend';

export function Library() {
  const route = useRoute();
  const view = (route.params.get('view') as View) || 'curriculum';
  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <PageHeader
        title="Curriculum Library"
        description={`${subjects.length} subjects · ${concepts.length} concepts · ${questions.length} questions · ${misconceptions.length} misconceptions · ${Object.keys(VIZ).length} visualizations — all bundled with the app, all editable as plain TypeScript data.`}
        actions={
          <Tabs<View>
            value={view}
            onChange={(v) => navigate('library', { view: v === 'curriculum' ? undefined : v })}
            tabs={[
              { id: 'curriculum', label: 'Curriculum' },
              { id: 'visualizations', label: 'Visualizations' },
              { id: 'extend', label: 'Add content' },
            ]}
          />
        }
      />
      <div className="mt-6">
        {view === 'curriculum' && <Curriculum />}
        {view === 'visualizations' && <Gallery />}
        {view === 'extend' && <Extend />}
      </div>
    </div>
  );
}

function Curriculum() {
  const { derived } = useCortex();
  const [q, setQ] = useState('');
  const [subject, setSubject] = useState<SubjectId | 'all'>('all');
  const [open, setOpen] = useState<string | null>(null);
  const depth = depthMap(conceptById);
  const list = concepts
    .filter((c) => subject === 'all' || c.subject === subject)
    .filter((c) => `${c.title} ${c.summary}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.subject.localeCompare(b.subject) || depth[a.id] - depth[b.id]);

  return (
    <div>
      <div className="grid md:grid-cols-3 gap-3 mb-6">
        {subjects.map((s) => {
          const cs = concepts.filter((c) => c.subject === s.id);
          return (
            <button key={s.id} onClick={() => setSubject(subject === s.id ? 'all' : s.id)} className={clsx('card p-4 text-left transition', subject === s.id ? '!border-accent/60 ring-1 ring-accent/30' : 'hover:border-faint/40')} aria-pressed={subject === s.id}>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} />
                <span className="text-sm font-medium">{s.title}</span>
              </div>
              <p className="text-xs text-muted mt-1.5 leading-relaxed">{s.description}</p>
              <p className="text-2xs text-faint mt-2 num">
                {cs.length} concepts · {cs.reduce((n, c) => n + (questionsByConcept[c.id]?.length ?? 0), 0)} questions · {misconceptions.filter((m) => cs.some((c) => c.id === m.conceptId)).length} misconceptions
              </p>
            </button>
          );
        })}
      </div>
      <div className="relative max-w-sm mb-3">
        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
        <input className="input pl-8" placeholder="Search concepts" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search concepts" />
      </div>
      <div className="card divide-y divide-line">
        {list.map((c) => {
          const isOpen = open === c.id;
          const qs = questionsByConcept[c.id] ?? [];
          const mis = misconceptions.filter((m) => m.conceptId === c.id);
          return (
            <div key={c.id}>
              <button className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-raised/40" onClick={() => setOpen(isOpen ? null : c.id)} aria-expanded={isOpen}>
                {isOpen ? <ChevronDown size={14} className="text-faint" /> : <ChevronRight size={14} className="text-faint" />}
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: subjects.find((s) => s.id === c.subject)!.color }} />
                <span className="text-sm font-medium flex-1 truncate">{c.title}</span>
                <span className="hidden sm:inline text-2xs text-faint num">
                  level {depth[c.id] + 1} · {qs.length} q · {c.estMinutes} min
                </span>
                <StatusBadge status={derived.mastery[c.id].status} />
              </button>
              {isOpen && (
                <div className="px-11 pb-5 grid md:grid-cols-2 gap-5">
                  <div>
                    <p className="text-sm text-ink/90 leading-relaxed">{c.summary}</p>
                    <p className="text-xs text-muted mt-2">
                      <b className="text-ink font-medium">Requires:</b> {c.prerequisites.length ? c.prerequisites.map((p) => conceptById[p].title).join(', ') : 'nothing — an entry point'}
                    </p>
                    <p className="text-xs text-muted mt-1">
                      <b className="text-ink font-medium">Unlocks:</b>{' '}
                      {concepts
                        .filter((x) => x.prerequisites.includes(c.id))
                        .map((x) => x.title)
                        .join(', ') || '—'}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      <a className="btn-secondary btn-sm" href={href('studio', { concept: c.id })}>
                        <BookOpen size={13} /> Lesson
                      </a>
                      <a className="btn-ghost btn-sm" href={href('map', { concept: c.id })}>
                        <MapIcon size={13} /> Map
                      </a>
                      <a className="btn-ghost btn-sm" href={href('practice', { mode: 'targeted', concept: c.id })}>
                        Practice
                      </a>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <h4 className="label mb-1.5">Questions ({qs.length})</h4>
                      <ul className="space-y-1">
                        {qs.map((x) => (
                          <li key={x.id} className="text-xs text-muted truncate">
                            <span className="num text-faint mr-1.5">{'●'.repeat(x.difficulty)}</span>
                            {x.prompt}
                          </li>
                        ))}
                      </ul>
                    </div>
                    {mis.length > 0 && (
                      <div>
                        <h4 className="label mb-1.5">Misconceptions</h4>
                        {mis.map((m) => (
                          <a key={m.id} href={href('lab', { m: m.id })} className="block text-xs text-rose hover:underline">
                            {m.name}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Gallery() {
  const [active, setActive] = useState<VizId>('angles');
  const ids = Object.keys(VIZ) as VizId[];
  return (
    <div className="grid lg:grid-cols-[240px_1fr] gap-6">
      <nav className="space-y-1" aria-label="Visualizations">
        {ids.map((id) => (
          <button key={id} onClick={() => setActive(id)} className={clsx('w-full text-left px-3 py-2 rounded-lg text-sm', active === id ? 'bg-raised text-ink font-medium border border-line' : 'text-muted hover:text-ink')}>
            <Shapes size={13} className="inline mr-2 -mt-0.5" />
            {VIZ[id].title}
          </button>
        ))}
      </nav>
      <Card className="p-5">
        <h3 className="text-sm font-semibold">{VIZ[active].title}</h3>
        <p className="text-xs text-muted mt-0.5 mb-4">{VIZ[active].description}</p>
        <Visualization key={active} id={active} />
        <p className="text-2xs text-faint mt-4">
          Used in:{' '}
          {concepts
            .filter((c) => c.visualization === active)
            .map((c) => c.title)
            .join(', ') || 'misconception activities'}
        </p>
      </Card>
    </div>
  );
}

const SCHEMA = `// src/data/curriculum/<subject>.ts
export const concepts: Concept[] = [{
  id: 'geo-new-concept',          // unique, kebab-case
  subject: 'geometry',
  title: 'New Concept',
  summary: 'One line shown in lists and the map.',
  explanation: 'Paragraph one.\\n\\nParagraph two.',
  keyIdeas: ['Idea → consequence', '...'],
  prerequisites: ['geo-angles'],   // must exist; cycles fail the tests
  difficulty: 3, estMinutes: 20,
  workedExample: { problem: '...', steps: ['...'], answer: '...' },
  visualization: 'angles',          // optional: one of the 8 viz ids
  difficultyNotes: 'Why students find this hard.',
}];

// src/data/questions/<subject>.ts
{
  id: 'q-new-1', conceptId: 'geo-new-concept', type: 'mc', difficulty: 2,
  prompt: '...',
  choices: [
    { id: 'a', text: '...', rationale: 'Why this is right.' },
    { id: 'b', text: '...', rationale: 'Why someone picks it.',
      misconceptionId: 'mc-some-pattern' },   // a diagnostic distractor
  ],
  answer: 'a', explanation: '...', hints: ['Gentle nudge', 'Bigger nudge'],
}

// src/data/misconceptions.ts
{
  id: 'mc-some-pattern', name: 'Short name', conceptId: 'geo-new-concept',
  description: 'What the student is probably thinking.',
  correctExplanation: 'The correct idea, phrased as a contrast.',
  activity: { title: '...', steps: ['...'], vizId: 'angles' },
  reviewQuestionId: 'q-new-1',
}`;

function Extend() {
  return (
    <div className="grid lg:grid-cols-5 gap-6">
      <div className="lg:col-span-2 space-y-4 text-sm text-muted leading-relaxed">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
            <Boxes size={15} /> Content is data
          </h3>
          <p className="mt-2">Every concept, question and misconception is a typed object. The engines never mention a specific subject, so a new subject is new data plus a color — no engine changes.</p>
        </Card>
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
            <FlaskConical size={15} /> The test suite guards the content
          </h3>
          <ul className="mt-2 space-y-1.5 list-disc pl-4">
            <li>Prerequisites must exist and form no cycles.</li>
            <li>Correct answers must not carry misconception tags.</li>
            <li>Every misconception needs at least two questions that can reveal it — otherwise “recurring” could never be reached.</li>
            <li>Every concept needs at least two questions, and every question a valid answer.</li>
          </ul>
          <p className="mt-2">
            Run <code className="font-mono text-ink">npm test</code> after editing.
          </p>
        </Card>
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-ink">History module</h3>
          <p className="mt-2">Modern World History is included as a small demonstration that the same engines work outside mathematics — causation chains, source reliability and misconceptions like “sequence implies cause”.</p>
        </Card>
      </div>
      <Card className="lg:col-span-3 p-5">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <FileCode2 size={15} /> Schema
        </h3>
        <pre className="mt-3 text-[11.5px] leading-relaxed font-mono bg-raised/60 border border-line rounded-lg p-4 overflow-auto max-h-[560px] text-muted">{SCHEMA}</pre>
      </Card>
    </div>
  );
}
