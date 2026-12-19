# CORTEX — Adaptive Learning Intelligence

CORTEX works out *why* a student is struggling. It doesn't just record a wrong answer. It traces the miss to a missing prerequisite or a specific misconception, then builds a learning path that starts at the root cause.

It is a complete, local-first web app. There is no account, no server and no AI service. All reasoning is deterministic and explained on screen.

> Built for ConstructEd 2026. The demo student, **Maya Chen**, is fictional, and all of her activity is scripted example data.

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

Content: 3 subjects (Geometry, Algebra Foundations, and a small Modern World History module), 29 concepts, 97 questions, 22 misconceptions and 8 interactive math visualizations.

## Data and privacy

- Everything is stored in your browser (IndexedDB, with a localStorage fallback). Nothing is uploaded.
- **Settings → Your data** exports and imports a workspace as JSON, resets progress, or deletes a workspace.
- The demo workspace is separate from your own and can be restored at any time.
- No personal information is required beyond a display name, which can be anything.

## Deploying (static hosting)

The build is a static site with relative asset paths (`base: './'`) and hash routing, so it works from any static host or subfolder with no server rewrites. **Nothing has been deployed.** These steps are for you to run if you choose to.

- **Vercel:** import the repo. Framework preset: Vite. Build command `npm run build`. Output directory `dist`.
- **Netlify:** build command `npm run build`. Publish directory `dist`. Or drag the `dist/` folder onto the Netlify dashboard.
- **GitHub Pages:** run `npm run build` and publish `dist/` (for example with `actions/deploy-pages`, or by pushing `dist/` to a `gh-pages` branch). Hash routing means no 404 fallback is needed.

No environment variables or secrets are used.

## Documentation

- [HACKATHON_SUBMISSION.md](HACKATHON_SUBMISSION.md): the pitch, the problem, and what makes it different
- [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md): engines, data model, state, testing
- [EVALUATION.md](EVALUATION.md): synthetic evaluation method, results and limitations
- [DEMO_SCRIPT.md](DEMO_SCRIPT.md): a timed 2-minute demo
- [ROADMAP.md](ROADMAP.md): what's next, and what is unfinished
- [AI_DISCLOSURE.md](AI_DISCLOSURE.md): how AI was used to build this

## Honest limitations

CORTEX's model parameters are hand-set defaults. They have **not** been validated with real students. The question bank is small. Misconception detection only recognizes patterns the content authors anticipated. CORTEX describes answer patterns in this app, and it does not diagnose learning disabilities or any other condition. See [EVALUATION.md](EVALUATION.md).
