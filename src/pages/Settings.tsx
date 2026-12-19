import { Download, FlaskConical, Moon, RotateCcw, Shield, Sun, Trash2, Upload, UserRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { SubjectId } from '../types';
import { subjects } from '../data';
import { MASTERY_PARAMS } from '../engine/mastery';
import { MISCONCEPTION_PARAMS } from '../engine/misconceptions';
import { exportWorkspace, parseImport } from '../store/persistence';
import { Card, Modal, PageHeader, SectionTitle } from '../components/ui';
import { useCortex } from '../store/CortexProvider';
import { downloadText } from '../lib/format';

export function SettingsPage() {
  const { state, ws, dispatch } = useCortex();
  const p = ws.profile;
  const fileRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [confirm, setConfirm] = useState<null | 'reset' | 'delete'>(null);
  const [name, setName] = useState(ws.name);
  useEffect(() => setName(ws.name), [ws.id, ws.name]);

  const doExport = () => {
    downloadText(`cortex-${ws.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${new Date().toISOString().slice(0, 10)}.json`, exportWorkspace(ws));
    setNotice({ kind: 'ok', text: 'Exported. The file contains this workspace only and never leaves your device unless you share it.' });
  };
  const doImport = async (file: File) => {
    try {
      const imported = parseImport(await file.text());
      dispatch({ type: 'IMPORT_WORKSPACE', workspace: imported });
      setNotice({ kind: 'ok', text: `Imported “${imported.name}” as a new workspace and switched to it.` });
    } catch (e) {
      setNotice({ kind: 'error', text: e instanceof Error ? e.message : 'Import failed.' });
    }
  };
  const workspaceCount = Object.keys(state.workspaces).length;

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto">
      <PageHeader title="Settings" description="Profile, appearance, your data, and exactly how CORTEX reaches its conclusions." />

      {notice && (
        <div role="status" className={`mt-4 rounded-lg border px-4 py-2.5 text-sm ${notice.kind === 'ok' ? 'border-teal/40 bg-teal/5 text-ink' : 'border-rose/40 bg-rose/5 text-rose'}`}>
          {notice.text}
        </div>
      )}

      <Card className="p-6 mt-6">
        <SectionTitle title="Profile" icon={<UserRound size={15} />} hint="Only what CORTEX needs. No email, no account." />
        <div className="grid sm:grid-cols-2 gap-4">
          <label>
            <span className="label">Display name</span>
            <input className="input mt-1.5" value={p.displayName} onChange={(e) => dispatch({ type: 'UPDATE_PROFILE', profile: { displayName: e.target.value } })} />
          </label>
          <label>
            <span className="label">Grade level</span>
            <select className="input mt-1.5" value={p.gradeLevel} onChange={(e) => dispatch({ type: 'UPDATE_PROFILE', profile: { gradeLevel: Number(e.target.value) } })}>
              {[6, 7, 8, 9, 10, 11, 12].map((g) => (
                <option key={g} value={g}>
                  Grade {g}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Daily study minutes</span>
            <div className="flex items-center gap-3 mt-1.5">
              <input type="range" min={10} max={90} step={5} value={p.minutesPerDay} onChange={(e) => dispatch({ type: 'UPDATE_PROFILE', profile: { minutesPerDay: Number(e.target.value) } })} className="flex-1 accent-[rgb(var(--accent))]" />
              <span className="num text-sm w-14 text-right">{p.minutesPerDay} min</span>
            </div>
          </label>
          <div>
            <span className="label">Subjects</span>
            <div className="flex flex-wrap gap-2 mt-1.5">
              {subjects.map((s) => {
                const on = p.subjects.includes(s.id);
                return (
                  <button
                    key={s.id}
                    className={`chip cursor-pointer !h-8 ${on ? '!border-accent/60 !bg-accent/10 !text-ink' : ''}`}
                    aria-pressed={on}
                    onClick={() => {
                      const next: SubjectId[] = on ? p.subjects.filter((x) => x !== s.id) : [...p.subjects, s.id];
                      if (next.length) dispatch({ type: 'UPDATE_PROFILE', profile: { subjects: next } });
                    }}
                  >
                    {s.title}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6 mt-6">
        <SectionTitle title="Appearance & accessibility" />
        <div className="flex flex-wrap gap-6">
          <div>
            <span className="label">Theme</span>
            <div className="flex gap-2 mt-1.5">
              <button className={state.ui.theme === 'dark' ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'} onClick={() => dispatch({ type: 'SET_THEME', theme: 'dark' })}>
                <Moon size={13} /> Dark
              </button>
              <button className={state.ui.theme === 'light' ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'} onClick={() => dispatch({ type: 'SET_THEME', theme: 'light' })}>
                <Sun size={13} /> Light
              </button>
            </div>
          </div>
          <label className="flex items-start gap-3 max-w-sm cursor-pointer">
            <input type="checkbox" className="w-4 h-4 mt-1 accent-[rgb(var(--accent))]" checked={state.ui.reducedMotion} onChange={(e) => dispatch({ type: 'SET_REDUCED_MOTION', value: e.target.checked })} />
            <span>
              <span className="text-sm">Reduce motion</span>
              <span className="block text-xs text-muted mt-0.5">Turns off transitions and animated edges. Your system’s reduced-motion preference is also respected.</span>
            </span>
          </label>
        </div>
      </Card>

      <Card className="p-6 mt-6">
        <SectionTitle title="Your data" icon={<Shield size={15} />} hint={`Workspace: ${ws.name}${ws.kind === 'demo' ? ' (fictional demo data)' : ''}`} />
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex-1 min-w-[220px]">
            <span className="label">Workspace name</span>
            <input className="input mt-1.5" value={name} onChange={(e) => setName(e.target.value)} onBlur={() => name.trim() && name !== ws.name && dispatch({ type: 'RENAME_WORKSPACE', name: name.trim() })} disabled={ws.kind === 'demo'} />
          </label>
        </div>
        <div className="flex flex-wrap gap-2 mt-4">
          <button className="btn-secondary btn-sm" onClick={doExport}>
            <Download size={13} /> Export JSON
          </button>
          <button className="btn-secondary btn-sm" onClick={() => fileRef.current?.click()}>
            <Upload size={13} /> Import JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            aria-label="Import workspace JSON file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void doImport(f);
              e.target.value = '';
            }}
          />
          <button className="btn-secondary btn-sm" onClick={() => dispatch({ type: 'LOAD_DEMO' })}>
            <FlaskConical size={13} /> Open demo workspace
          </button>
          <button className="btn-ghost btn-sm" onClick={() => setConfirm('reset')}>
            <RotateCcw size={13} /> {ws.kind === 'demo' ? 'Restore demo data' : 'Reset progress'}
          </button>
          {ws.kind !== 'demo' && workspaceCount > 1 && (
            <button className="btn-ghost btn-sm !text-rose" onClick={() => setConfirm('delete')}>
              <Trash2 size={13} /> Delete workspace
            </button>
          )}
        </div>
        <div className="mt-5 rounded-lg bg-raised/60 border border-line px-4 py-3 text-xs text-muted leading-relaxed space-y-1.5">
          <p>
            <b className="text-ink">Local-first.</b> Everything is stored in this browser (IndexedDB). There is no server, no account, no analytics, and no AI service — nothing you enter is uploaded anywhere.
          </p>
          <p>Clearing your browser’s site data removes it. Export regularly if you want a backup.</p>
          <p>The demo workspace is separate from yours and contains a fictional student. Resetting it restores the original demo data.</p>
        </div>
      </Card>

      <Card className="p-6 mt-6" id="how-mastery-works">
        <SectionTitle title="How mastery works" hint="Every number in CORTEX comes from these rules. No hidden model." />
        <div className="prose-cx text-sm">
          <h4>1 · Mastery estimate</h4>
          <p>
            Each concept keeps a Beta(α, β) belief about how likely you are to answer it correctly. It starts from your self-reported familiarity (prior mean {MASTERY_PARAMS.familiarityPrior.join(' / ')}, worth {MASTERY_PARAMS.priorStrength} answers). Every answer adds weighted evidence: a correct answer to α, a wrong one to β. Older evidence slowly counts less (×{MASTERY_PARAMS.recency} per new answer), so recent work matters most.
          </p>
          <h4>2 · How much one answer counts</h4>
          <ul>
            <li>Harder items count more when right and less when wrong (×0.7 / 1.0 / 1.3).</li>
            <li>Each hint reduces the credit for a correct answer by {MASTERY_PARAMS.hintPenalty * 100}% (minimum {MASTERY_PARAMS.minHintFactor * 100}%).</li>
            <li>Correct guesses count half; confident wrong answers count a bit more (×{MASTERY_PARAMS.wrongConfidence[3]}).</li>
            <li>Lesson checks count ×{MASTERY_PARAMS.sourceWeight.lesson} (you just saw the explanation); review items ×{MASTERY_PARAMS.sourceWeight.review}.</li>
          </ul>
          <h4>3 · Status</h4>
          <p>
            <b>Mastered</b> needs an estimate ≥ {MASTERY_PARAMS.masteredMean * 100}%, a cautious lower bound (estimate − 1 s.d.) ≥ {MASTERY_PARAMS.masteredLowerBound * 100}%, and at least {MASTERY_PARAMS.minEvidence} answers — so two lucky answers are never enough. <b>Practicing</b> starts at {MASTERY_PARAMS.practicingThreshold * 100}%.
          </p>
          <h4>4 · Forgetting</h4>
          <p>
            Retention is modeled as {MASTERY_PARAMS.reviewRetentionThreshold}^(days ÷ stability). Stability starts at {MASTERY_PARAMS.initialStabilityDays} days, doubles when you answer correctly after a real gap, and halves after a miss. When retention drops below {MASTERY_PARAMS.reviewRetentionThreshold * 100}% the concept is marked <b>needs review</b>.
          </p>
          <h4>5 · Misconceptions</h4>
          <p>
            Some wrong answers are designed to reveal a specific misunderstanding. One such answer is a <b>single</b> observation (maybe a slip). It becomes <b>recurring</b> only on at least {MISCONCEPTION_PARAMS.recurringMinQuestions} different questions and in at least {Math.round(MISCONCEPTION_PARAMS.recurringMinRate * 100)}% of the chances to show it. {MISCONCEPTION_PARAMS.resolveStreak} correct answers in a row on those items mark it <b>resolved</b>.
          </p>
          <h4>Limitations</h4>
          <ul>
            <li>The parameters are hand-set, reasonable defaults — they have not been fitted to or validated on real student data.</li>
            <li>The question bank is small, so estimates rest on few items and can swing.</li>
            <li>Misconception detection only sees the patterns the question writers anticipated.</li>
            <li>CORTEX describes answer patterns in this app. It does not and cannot diagnose learning disabilities or any other condition.</li>
          </ul>
        </div>
      </Card>

      <Modal open={confirm === 'reset'} onClose={() => setConfirm(null)} title={ws.kind === 'demo' ? 'Restore demo data?' : 'Reset progress?'}>
        <p className="text-sm text-muted">
          {ws.kind === 'demo' ? 'The demo workspace returns to its original state.' : 'All answers, sessions, diagnostics, notes, flashcards and your path in this workspace will be permanently deleted. Your profile is kept. Consider exporting first.'}
        </p>
        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-ghost" onClick={() => setConfirm(null)}>
            Cancel
          </button>
          <button
            className="btn bg-rose text-white hover:bg-rose/90"
            onClick={() => {
              dispatch({ type: 'RESET_WORKSPACE' });
              setConfirm(null);
              setNotice({ kind: 'ok', text: ws.kind === 'demo' ? 'Demo data restored.' : 'Progress reset.' });
            }}
          >
            {ws.kind === 'demo' ? 'Restore' : 'Reset'}
          </button>
        </div>
      </Modal>
      <Modal open={confirm === 'delete'} onClose={() => setConfirm(null)} title="Delete this workspace?">
        <p className="text-sm text-muted">“{ws.name}” and everything in it will be permanently removed from this browser.</p>
        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-ghost" onClick={() => setConfirm(null)}>
            Cancel
          </button>
          <button
            className="btn bg-rose text-white hover:bg-rose/90"
            onClick={() => {
              dispatch({ type: 'DELETE_WORKSPACE', id: ws.id });
              setConfirm(null);
            }}
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}
