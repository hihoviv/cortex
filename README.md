# CORTEX — Adaptive Learning Intelligence

CORTEX works out *why* a student is struggling. It doesn't just record a wrong answer. It traces the miss to a missing prerequisite or a specific misconception, then builds a learning path that starts at the root cause.

It is a complete, local-first web app. There is no account, no server and no AI service. All reasoning is deterministic and explained on screen.

> Built for ConstructEd 2026. The demo student, **Maya Chen**, is fictional, and all of her activity is scripted example data.

![Diagnostic results tracing a root cause from Triangle Similarity down to Ratios & Proportions](docs/screenshots/03-diagnostic-results.png)

## The problem

Practice tools usually report *that* an answer is wrong, not *why*. A student failing triangle similarity may actually be scaling ratios by adding instead of multiplying, a misconception two prerequisite levels down. Re-drilling similarity won't fix that. CORTEX runs one loop: **diagnose → explain the misconception → find the missing prerequisite → plan → learn → re-measure**.

**Who it's for:** middle- and high-school students. The demo covers Algebra Foundations and Geometry. A small World History module shows that the engine isn't tied to math.

**▶ Try it in your browser: [https://hihoviv.github.io/cortex/](https://hihoviv.github.io/cortex/)** (no install or account; click *Skip — explore the demo*, then *Guided demo*).

## Quick start

Requires Node 18+ (developed on Node 24).

```bash
npm install
npm run dev        # http://localhost:5173
```

At the first screen, choose **"Skip — explore the demo"**. Then press **Guided demo** at the bottom of the sidebar for the 2-minute, 6-step walkthrough.

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check, then a production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | 51 unit and integration tests (Vitest) |
| `npm run evaluate` | Synthetic evaluation; prints a markdown results table |
| `npm run typecheck` | TypeScript only |
| `npm run screenshots` | Regenerate `docs/screenshots/` (needs Chrome and `npm run preview` running) |

## What's inside

| Page | Purpose |
|---|---|
| **Overview** | Today's plan, mastery by subject, trend, open misconceptions, gaps |
| **Knowledge Map** | Interactive prerequisite graph (React Flow); click a concept for its evidence and why it may be hard |
| **Diagnostics** | Adaptive 6–10 item checks that drill into prerequisites after a miss, with a root-cause report |
| **Learning Path** | A plan built from the prerequisite graph; every step says why; reordering only where prerequisites allow |
| **Study Studio** | Lessons (worked example, interactive visualization, checks with progressive hints, explain-it-yourself), Leitner flashcards, notes |
| **Practice Arena** | Targeted, mixed, misconception, exam (deferred feedback), spaced and confidence modes |
| **Misconception Lab** | Evidence-backed patterns (a single slip vs. a recurring pattern), targeted activities, catalog |
| **Analytics** | Seven Recharts views with filters, each with a table view |
| **Curriculum Library** | All content, the visualization gallery and the extension schema |
| **Settings** | Profile, theme, reduced motion, export/import/reset, and "How mastery works" |

| | |
|---|---|
| ![Knowledge map](docs/screenshots/02-knowledge-map.png) | ![Misconception Lab](docs/screenshots/04-misconception-lab.png) |
| ![Learning path](docs/screenshots/05-learning-path.png) | ![Lesson visualization](docs/screenshots/06-lesson-visualization.png) |

Content: 3 subjects (Geometry, Algebra Foundations, and a small Modern World History module), 29 concepts, 97 questions, 22 misconceptions and 8 interactive math visualizations.

## Data and privacy

- Everything is stored in your browser (IndexedDB, with a localStorage fallback). Nothing is uploaded.
- **Settings → Your data** exports and imports a workspace as JSON, resets progress, or deletes a workspace.
- The demo workspace is separate from your own and can be restored at any time.
- No personal information is required beyond a display name, which can be anything.

## Deploying (static hosting)

The build is a static site (relative paths, hash routing) that works on any free static host: Netlify, Vercel or GitHub Pages. No environment variables or secrets are used. It is live on GitHub Pages at https://hihoviv.github.io/cortex/ and redeploys automatically on every push to `main` (`.github/workflows/deploy.yml` runs the tests, builds and publishes). Other hosts: [DEPLOYMENT.md](DEPLOYMENT.md).

## Documentation

- [HACKATHON_SUBMISSION.md](HACKATHON_SUBMISSION.md): the Devpost write-up draft, in Devpost's sections
- [SUBMISSION_CHECKLIST.md](SUBMISSION_CHECKLIST.md): deadline, eligibility, and what to submit
- [DEPLOYMENT.md](DEPLOYMENT.md): how to publish a free prototype link
- [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md): engines, data model, state, testing
- [EVALUATION.md](EVALUATION.md): synthetic evaluation method, results and limitations
- [DEMO_SCRIPT.md](DEMO_SCRIPT.md): a captioned screen-recording script (no face or live presentation needed)
- [ROADMAP.md](ROADMAP.md): what's next, and what is unfinished
- [AI_DISCLOSURE.md](AI_DISCLOSURE.md): how AI was used to build this
- [PROGRESS.md](PROGRESS.md): development log and how to resume
- [LICENSE](LICENSE): MIT

## Honest limitations

CORTEX's model parameters are hand-set defaults. They have **not** been validated with real students. The question bank is small. Misconception detection only recognizes patterns the content authors anticipated. CORTEX describes answer patterns in this app, and it does not diagnose learning disabilities or any other condition. See [EVALUATION.md](EVALUATION.md).
