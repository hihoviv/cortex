import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Clock, Eye, FlaskConical, Layers, Lightbulb, PenLine, PlayCircle, Target } from 'lucide-react';
import { useState } from 'react';
import type { Profile, SubjectId } from '../types';
import { concepts, subjects } from '../data';
import { Logo } from '../components/shell/Logo';
import { useCortex } from '../store/CortexProvider';
import { defaultProfile } from '../store/workspace';
import { navigate } from '../lib/router';

const STEPS = ['About you', 'Subjects', 'Familiarity', 'Goals', 'Study habits'] as const;

const ACTIVITIES = [
  { id: 'lesson', label: 'Guided lessons', icon: Layers },
  { id: 'practice', label: 'Practice problems', icon: Target },
  { id: 'visual', label: 'Interactive visuals', icon: Eye },
  { id: 'flashcards', label: 'Flashcards', icon: Lightbulb },
  { id: 'reflection', label: 'Explaining in my own words', icon: PenLine },
];

const FAMILIARITY = ['New to me', 'Seen it before', 'Fairly confident'];

export function Onboarding() {
  const { dispatch } = useCortex();
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>({ ...defaultProfile(), displayName: '' });
  const set = (patch: Partial<Profile>) => setP((prev) => ({ ...prev, ...patch }));

  const goalOptions = concepts.filter((c) => p.subjects.includes(c.subject) && c.difficulty >= 2);
  const canNext = step === 0 ? true : step === 1 ? p.subjects.length > 0 : true;

  const finish = () => {
    const profile: Profile = { ...p, displayName: p.displayName.trim() || 'Student', targetConcepts: p.goals };
    dispatch({ type: 'COMPLETE_ONBOARDING', profile, name: `${profile.displayName.split(' ')[0]}'s workspace` });
    navigate('diagnostics');
  };

  return (
    <div className="min-h-full flex">
      <div className="hidden lg:flex w-[420px] shrink-0 flex-col justify-between border-r border-line bg-surface p-10">
        <div className="flex items-center gap-3">
          <Logo size={30} />
          <div>
            <div className="text-sm font-semibold tracking-[0.18em]">CORTEX</div>
            <div className="text-2xs text-faint">Adaptive learning intelligence</div>
          </div>
        </div>
        <div>
          <p className="text-lg leading-snug font-medium text-ink">
            Getting an answer wrong is information.
            <br />
            <span className="text-muted">CORTEX works out what it says about how you are thinking, and what to learn next.</span>
          </p>
          <ul className="mt-8 space-y-3 text-sm text-muted">
            {['Diagnoses the misconception behind a wrong answer', 'Traces difficulty back to missing prerequisites', 'Builds a study path that starts at the root cause', 'Stores everything locally in your browser'].map((t) => (
              <li key={t} className="flex gap-2.5">
                <Check size={16} className="text-teal shrink-0 mt-0.5" />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-2xs text-faint leading-relaxed">No account needed. Nothing you enter leaves this device unless you export it.</p>
      </div>

      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-between px-6 sm:px-10 h-16 border-b border-line">
          <div className="flex items-center gap-2">
            {STEPS.map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <span className={clsx('h-1.5 rounded-full transition-all', i === step ? 'w-6 bg-accent' : i < step ? 'w-3 bg-accent/50' : 'w-3 bg-raised')} />
              </div>
            ))}
            <span className="text-xs text-muted ml-2">
              Step {step + 1} of {STEPS.length} · {STEPS[step]}
            </span>
          </div>
          <button className="btn-secondary btn-sm" onClick={() => dispatch({ type: 'LOAD_DEMO' })}>
            <PlayCircle size={14} /> Skip — explore the demo
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="max-w-xl mx-auto px-6 py-12">
            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.18 }}>
                {step === 0 && (
                  <section>
                    <h1 className="text-xl font-semibold">Let’s set up your workspace</h1>
                    <p className="text-sm text-muted mt-1">A first name or nickname is enough. CORTEX does not need an email or account.</p>
                    <label className="block mt-8">
                      <span className="label">What should we call you?</span>
                      <input className="input mt-2" value={p.displayName} onChange={(e) => set({ displayName: e.target.value })} placeholder="e.g. Alex" autoFocus maxLength={40} />
                    </label>
                    <div className="mt-6">
                      <span className="label">Grade level</span>
                      <div className="grid grid-cols-6 gap-2 mt-2">
                        {[7, 8, 9, 10, 11, 12].map((g) => (
                          <button key={g} onClick={() => set({ gradeLevel: g })} className={clsx('h-10 rounded-lg border text-sm num transition', p.gradeLevel === g ? 'border-accent bg-accent/10 text-ink' : 'border-line text-muted hover:border-faint/50')} aria-pressed={p.gradeLevel === g}>
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>
                )}

                {step === 1 && (
                  <section>
                    <h1 className="text-xl font-semibold">Which subjects are you working on?</h1>
                    <p className="text-sm text-muted mt-1">Choose one or more. You can change this later.</p>
                    <div className="mt-8 space-y-2.5">
                      {subjects.map((s) => {
                        const on = p.subjects.includes(s.id);
                        return (
                          <button
                            key={s.id}
                            onClick={() => set({ subjects: on ? p.subjects.filter((x) => x !== s.id) : [...p.subjects, s.id] })}
                            className={clsx('w-full text-left card p-4 flex items-start gap-3 transition', on ? '!border-accent/70 bg-accent/5' : 'hover:border-faint/40')}
                            aria-pressed={on}
                          >
                            <span className="mt-0.5 w-2.5 h-2.5 rounded-full shrink-0" style={{ background: s.color }} />
                            <span className="flex-1">
                              <span className="block text-sm font-medium">{s.title}</span>
                              <span className="block text-xs text-muted mt-0.5">{s.description}</span>
                            </span>
                            <span className={clsx('w-5 h-5 rounded-md border grid place-items-center', on ? 'bg-accent border-accent text-white' : 'border-line')}>{on && <Check size={13} />}</span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {step === 2 && (
                  <section>
                    <h1 className="text-xl font-semibold">How familiar are these already?</h1>
                    <p className="text-sm text-muted mt-1">This sets a cautious starting estimate. It counts for less than two answers — your actual work quickly outweighs it.</p>
                    <div className="mt-8 space-y-5">
                      {p.subjects.map((sid: SubjectId) => (
                        <div key={sid}>
                          <div className="text-sm font-medium mb-2">{subjects.find((s) => s.id === sid)!.title}</div>
                          <div className="grid grid-cols-3 gap-2">
                            {FAMILIARITY.map((label, lvl) => (
                              <button
                                key={label}
                                onClick={() => set({ familiarity: { ...p.familiarity, [sid]: lvl as 0 | 1 | 2 } })}
                                className={clsx('h-10 rounded-lg border text-xs transition', (p.familiarity[sid] ?? 0) === lvl ? 'border-accent bg-accent/10 text-ink' : 'border-line text-muted hover:border-faint/50')}
                                aria-pressed={(p.familiarity[sid] ?? 0) === lvl}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {step === 3 && (
                  <section>
                    <h1 className="text-xl font-semibold">What are you aiming for?</h1>
                    <p className="text-sm text-muted mt-1">Pick a few concepts you need to understand (for a test, a unit, or curiosity). CORTEX will plan backwards from them.</p>
                    <div className="mt-8 flex flex-wrap gap-2">
                      {goalOptions.map((c) => {
                        const on = p.goals.includes(c.id);
                        return (
                          <button
                            key={c.id}
                            onClick={() => set({ goals: on ? p.goals.filter((g) => g !== c.id) : [...p.goals, c.id] })}
                            className={clsx('h-8 px-3 rounded-full border text-xs transition', on ? 'border-accent bg-accent/10 text-ink' : 'border-line text-muted hover:border-faint/50')}
                            aria-pressed={on}
                          >
                            {on && <Check size={12} className="inline mr-1 -mt-0.5" />}
                            {c.title}
                          </button>
                        );
                      })}
                    </div>
                    {p.goals.length === 0 && <p className="text-xs text-faint mt-4">No goals is fine — CORTEX will suggest the next concepts you are ready for.</p>}
                  </section>
                )}

                {step === 4 && (
                  <section>
                    <h1 className="text-xl font-semibold">How do you like to study?</h1>
                    <div className="mt-8">
                      <span className="label flex items-center gap-1.5">
                        <Clock size={12} /> Time available per day
                      </span>
                      <div className="flex items-center gap-4 mt-3">
                        <input type="range" min={10} max={90} step={5} value={p.minutesPerDay} onChange={(e) => set({ minutesPerDay: Number(e.target.value) })} className="flex-1 accent-[rgb(var(--accent))]" aria-label="Minutes per day" />
                        <span className="num text-sm w-16 text-right">{p.minutesPerDay} min</span>
                      </div>
                    </div>
                    <div className="mt-8">
                      <span className="label">Preferred activities</span>
                      <div className="grid sm:grid-cols-2 gap-2 mt-3">
                        {ACTIVITIES.map((a) => {
                          const on = p.preferredActivities.includes(a.id);
                          const Icon = a.icon;
                          return (
                            <button
                              key={a.id}
                              onClick={() => set({ preferredActivities: on ? p.preferredActivities.filter((x) => x !== a.id) : [...p.preferredActivities, a.id] })}
                              className={clsx('h-11 px-3 rounded-lg border text-sm flex items-center gap-2.5 transition', on ? 'border-accent bg-accent/10 text-ink' : 'border-line text-muted hover:border-faint/50')}
                              aria-pressed={on}
                            >
                              <Icon size={15} /> {a.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </section>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="flex items-center justify-between mt-12">
              <button className="btn-ghost" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
                <ArrowLeft size={15} /> Back
              </button>
              {step < STEPS.length - 1 ? (
                <button className="btn-primary" onClick={() => setStep((s) => s + 1)} disabled={!canNext}>
                  Continue <ArrowRight size={15} />
                </button>
              ) : (
                <button className="btn-primary" onClick={finish}>
                  <FlaskConical size={15} /> Create workspace & start diagnostic
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
