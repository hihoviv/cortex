# Technical Architecture

## Stack

React 18 · TypeScript (strict) · Vite · Tailwind CSS · Framer Motion · Recharts · React Flow (`@xyflow/react`) · Lucide icons · idb-keyval (IndexedDB) · Vitest + jsdom + fake-indexeddb.

There is no backend, no network calls at runtime, no AI model, no paid services and no secrets.

## Design principle: one evidence log, everything derived

The only learning data that is stored is an append-only list of `Evidence` records (one per answered question). Mastery, misconception findings, analytics and the "what changed" banner are all **recomputed** from that log by pure functions. This means:

- every view agrees with every other view
- the reasoning can be replayed and traced (each concept keeps a human-readable `trace`)
- the engines are trivially unit-testable

```
          ┌────────────── content (typed data) ──────────────┐
          │ concepts · prerequisites · questions · misconceptions │
          └──────────────────────────┬───────────────────────┘
answers → Evidence[] ──┬─► computeMastery()      → MasteryRecord per concept
                       ├─► detectMisconceptions() → MisconceptionFinding[]
                       ├─► buildReport()          → diagnostic conclusions
                       └─► analytics.ts           → chart series (replay by day)
           mastery + findings + graph ─► generatePath() → LearningPath
           mastery + findings + session ─► selectPracticeQuestion() → item + reason
```

## Source layout

```
src/
  types.ts                 domain types = persisted schema (SCHEMA_VERSION)
  data/                    curriculum, questions, misconceptions, demo workspace
  engine/                  pure logic, no React
    graph.ts               ancestors/descendants, topoSort (cycle check), layered layout
    mastery.ts             Beta-posterior mastery + forgetting curve
    misconceptions.ts      slip vs. recurring pattern detection
    diagnostic.ts          adaptive item selection + root-cause report
    path.ts                prerequisite-aware path generation + reorder validation
    practice.ts            six practice modes, adaptive difficulty, Leitner flashcards
    grading.ts             grading (fractions, unicode minus), Evidence construction
    __tests__/             51 tests incl. the synthetic evaluation
  store/                   reducer, IndexedDB persistence, provider (derived state)
  lib/                     router (hash), formatting, analytics series, status colors
  components/              UI kit, QuestionCard, charts, shell, 8 visualizations
  pages/                   the 10 pages + onboarding
  tour/                    guided demo (6 steps)
```

## Engines

### Mastery (`engine/mastery.ts`)

Each concept holds Beta(α, β), the belief about the probability of a correct answer.

- **Prior:** mean 0.2 / 0.35 / 0.5 from the self-reported familiarity of the subject, with strength 1.5 pseudo-answers.
- **Update:** a correct answer adds `w` to α and a wrong answer adds `w` to β, where `w` is the product of:
  - difficulty: correct ×0.7 / 1.0 / 1.3; wrong ×1.3 / 1.0 / 0.7
  - hints: −30% per hint on correct answers, floor 30%
  - confidence: correct guess ×0.5 … sure ×1.0; wrong guess ×0.8 … confident wrong ×1.3
  - source: lesson ×0.8, review ×1.1
- **Recency:** before each update, α and β decay ×0.92 toward the prior, so old evidence fades and a student can recover.
- **Status:**
  - *mastered*: mean ≥ 0.80 **and** lower bound (mean − 1 s.d.) ≥ 0.60 **and** at least 4 answers
  - *practicing*: mean ≥ 0.60
  - *developing*: below that
  - *misconception*: overrides the above while a recurring pattern is active on the concept
- **Forgetting:** retention R = 0.7^(days / stability).
  - Stability starts at 2 days. It doubles on a correct answer after a gap of at least half the stability, rises ×1.15 on a massed correct answer, and halves on a miss.
  - `effective = p · (0.5 + 0.5R)`.
  - R < 0.7 → *needs review*.

These parameters are hand-set. The behavioral constraints they must satisfy are encoded as tests, for example "one correct answer is never mastery", "confident errors outweigh guesses", "estimates stay in [0, 1]".

### Misconception detection (`engine/misconceptions.ts`)

Each question knows which misconceptions it offers as an opportunity (the misconceptions linked to its distractors, or to its numeric wrong answers). For each misconception:

| Status | Rule |
|---|---|
| single | Occurred once (possibly a slip) |
| recurring | ≥ 2 distinct questions **and** ≥ 34% of opportunities |
| resolving | ≥ 1 correct opportunity answer since the last occurrence |
| resolved | 3 correct in a row since the last occurrence (2 for a single slip) |

### Adaptive diagnostic (`engine/diagnostic.ts`)

A task queue seeded with the target concepts:

- **miss** → enqueue the concept's direct prerequisites ("checking its prerequisite …")
- **misconception match** → enqueue a *different* item offering the same misconception, on its home concept ("one more item checks whether it recurs")
- **correct guess** → a confirmation item
- **correct, confident target answer** → one stretch item

It stops at 10 items, with a minimum of 6 (breadth fill). Every item stores the reason it was asked.

`buildReport` assigns each concept a verdict (secure, shaky or gap) and builds root-cause chains. It follows gap prerequisites downward and includes the home concepts of repeated misconceptions. It also reports calibration (confident errors, unsure correct answers) and a plain-language summary.

### Path generation (`engine/path.ts`)

1. **Targets:** unmastered goals, plus concepts with a recurring or resolving misconception, plus needs-review concepts. If there are none, the frontier (concepts whose prerequisites are ready).
2. Pull in every ancestor with effective mastery < 0.6.
3. **Activity kind:** misconception repair › review › lesson (no evidence, or p < 0.4) › practice.
4. **Priority:** `2·unblocks + 3·(1 − effective) + 3·misconception + 1.5·review + 1·goal + 0.5·preferred`.
5. Order greedily by priority, but only once a concept's in-path ancestors are placed. A `topoSort` check confirms the order.
6. Pack into days by minutes per day. `canMove` rejects any reorder that would put a concept before an ancestor.

### Practice (`engine/practice.ts`)

- **Base difficulty:** p < 0.4 → 1, < 0.7 → 2, otherwise 3.
- **Within a session:** two correct in a row → +1; a miss → −1.
- Each mode has its own selection rule, and every choice returns a human-readable reason.
- **Exam mode** defers feedback and records evidence only at the end.
- **Flashcards:** Leitner boxes with intervals 0 / 1 / 2 / 4 / 8 / 16 days.

## State and persistence

- **State:** `useReducer` in `CortexProvider`. `AppState` holds the workspaces, the active workspace id and UI preferences. Derived state (mastery and findings) is memoized from the evidence.
- **Saving:** state is written to IndexedDB (idb-keyval) with a 300 ms debounce, falling back to localStorage. `migrate()` gates on `SCHEMA_VERSION`.
- **Export/import:** export is `{ app: 'cortex', schemaVersion, exportedAt, workspace }`. On import the file is validated and loaded as a new *personal* workspace.
- **Demo workspace:** built deterministically from a script (`data/demo.ts`) relative to "now", so dates always look recent. It can be reset to its original state at any time.
- **Notifications** are generated in the reducer by comparing findings and mastery before and after new evidence (new recurring pattern, pattern resolved, concept mastered).

## UI

- **Routing:** hash routing (`#/page?params`), so deep links work on any static host. Every page reads its state from the URL (`?concept=`, `?m=`, `?mode=`), which is what lets the guided tour drive the app.
- **Theming:** CSS variables per theme (dark by default, light available); Tailwind maps the color tokens to the variables.
- **Charts:** the categorical slots (geometry, algebra, history) were checked with a palette validator for lightness band, chroma, color-vision-deficiency separation and contrast, on both theme surfaces. Every chart has a table view, and identity is never conveyed by color alone (legends and labels are present).
- **Knowledge map:** a deterministic layered layout (columns by prerequisite depth, rows ordered by subject and barycenter). Custom nodes. Edge roles: prerequisite trail, weak prerequisite (animated, rose) and unlocks (teal).
- **Accessibility:** skip link, focus rings, labelled controls, a keyboard-operable command palette (⌘K), `g`+digit navigation, arrow-key handles in the visualizations, a reduced-motion setting, and dialogs with focus return.

## Testing

`npm test` runs 51 tests:

- `data.test.ts`: content integrity (unique ids, prerequisites exist and form a DAG, valid answers, no misconception tag on a correct answer, and every misconception has at least 2 opportunity items so "recurring" is reachable)
- `mastery.test.ts`: 16 behavioral properties of the model
- `misconceptions.test.ts`: slip vs. recurring, resolution, false-alarm guards
- `engines.test.ts`: grading, graph, diagnostic flow, report root causes, path ordering and `canMove`, practice selection, adaptive difficulty, Leitner boxes
- `evaluation.test.ts`: the synthetic evaluation (see EVALUATION.md)

## Known technical debt

- Every page except the Overview loads on demand, and large libraries (React, Framer Motion, Recharts) are separate cacheable files. The first screen downloads about 310 KB gzipped of JavaScript (down from 418 KB), most of it Recharts; React Flow (~71 KB gzipped) loads only with the Knowledge Map. If a page file fails to load (offline, or a redeploy while the tab is open), the app reloads once and otherwise shows a Reload message instead of a blank screen.
- There are no end-to-end browser tests. The UI was verified manually in a browser, including the full guided tour.
- Analytics replays the evidence once per day for the selected range. That is fine for hundreds of answers but would need caching for years of data.
