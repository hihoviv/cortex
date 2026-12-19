# Evaluation

> **Read this first.** Everything below uses **simulated (synthetic) students** whose hidden knowledge we define in code. It tests whether CORTEX's algorithms are internally consistent: does the diagnostic find a gap we planted? It says **nothing** about real learners. No study with real students has been run, and we make no claims about learning gains, accuracy on real students, or clinical or scientific validity.

## How to reproduce

```bash
npm run evaluate
```

Source: [`src/engine/__tests__/evaluation.test.ts`](src/engine/__tests__/evaluation.test.ts). It is deterministic: a seeded PRNG (mulberry32) with seeds 1–10.

## Method

**Synthetic students.** Each one is defined by:

- a target (the diagnostic's focus concepts)
- a set of *gap* concepts (the student doesn't know them; everything else is known)
- a set of *held misconceptions*
- the *expected root cause* (the deepest gap beneath the target)

**Answer policy** (per question):

1. If the item offers a distractor for a misconception the student holds, choose it 85% of the time, as "sure".
2. Otherwise, if the concept is known, answer correctly 90% of the time.
3. Otherwise, pick a non-misconception wrong answer (an off-pattern guess).

This deliberately includes noise: known concepts are sometimes missed, and held misconceptions are sometimes not shown.

**Pipeline under test.** The full adaptive diagnostic (`createDiagnostic` → `nextQuestion` → `answerDiagnostic`), then `buildReport`, `detectMisconceptions`, `computeMastery` and `generatePath`, exactly as the app runs them.

**Metrics** (8 students × 10 seeds = 80 runs):

| Metric | Definition |
|---|---|
| Misconception recall | Of the held misconceptions *that the diagnostic actually offered*, the share that appeared in the report |
| False alarms | Misconceptions reported that the student does not hold |
| Root cause hit | The expected root concept appears among the report's root-cause chains |
| Path respects prerequisites | Every gap that is a prerequisite of a target is scheduled before that target |

## Results

Run on 2026-12-19 (unchanged across repeated runs):

| Student | Avg items | Misconception recall | False alarms | Root cause hit | Path respects prerequisites |
|---|---|---|---|---|---|
| S1 proportions gap → similarity | 7.4 | 9/10 | 0 | 6/10 | 10/10 |
| S2 similarity only | 6.3 | n/a | 0 | 8/10 | 10/10 |
| S3 all secure | 6.5 | n/a | 0 | n/a | 10/10 |
| S4 parallel-line confusion | 6.2 | 11/20 | 0 | 10/10 | 10/10 |
| S5 slope order errors | 6.1 | 9/10 | 0 | 9/10 | 10/10 |
| S6 SSA belief | 6.0 | 9/10 | 0 | 9/10 | 10/10 |
| S7 distributive → inequalities | 6.0 | 9/10 | 0 | 10/10 | 10/10 |
| S8 cause/consequence reversal | 6.0 | 10/10 | 0 | 8/10 | 10/10 |
| **Total** | | **57/70 (81%)** | **0** | **60/70 (86%)** | **80/80** |

S2's held misconception (`mc-sim-position`) was never offered within its runs, so its recall is n/a. S3 holds none.

Three of these properties are enforced as test assertions: recall > 75%, zero false alarms for the all-secure student, and 100% prerequisite-respecting paths.

## What the numbers do and don't show

**They show** that the components agree with each other. A planted prerequisite gap is usually traced. One distractor choice isn't escalated into a false finding. The path generator never schedules a target before a weak prerequisite.

**They don't show** that the approach works on real students. The simulated students follow the same assumptions the engine was built on (misconceptions show up as specific distractor choices, and knowledge is all-or-nothing per concept). Real students are noisier, partially know things, and make errors no distractor anticipates. Recall on real students would very likely be lower.

## Known weaknesses visible in the results

- **S4 (11/20 recall):** two misconceptions share the same items (corresponding vs. alternate angles, and co-interior angles). In a short diagnostic, choosing one distractor hides the other. A longer diagnostic, or items that isolate each pattern, would help.
- **S1 root cause (6/10):** the 10-item cap sometimes ends before the diagnostic drills two levels down to proportions. The chain stops at Dilations.
- **The question bank is small** (97 items), so the diagnostic can repeat items across sessions, and estimates rest on few observations.

## Model calibration

Mastery parameters (prior strength, evidence weights, thresholds) are hand-set from common-sense constraints, for example "two lucky answers must not reach *mastered*". These constraints are encoded as unit tests in `mastery.test.ts`. The parameters have not been fitted to response data. Doing that with real (consented, anonymized) data is the first item on the [roadmap](ROADMAP.md).
