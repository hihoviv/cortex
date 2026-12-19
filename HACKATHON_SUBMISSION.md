# CORTEX — Hackathon Submission (ConstructEd 2026)

## One line

CORTEX finds the *reason* behind a wrong answer — a missing prerequisite or a specific misconception — and turns it into a plan that starts at the root cause.

## The problem

Most practice tools report *that* a student is wrong ("62% on Similarity") but not *why*. A 9th-grader failing triangle similarity often has nothing wrong with similarity itself: they add instead of multiply when scaling (an additive-proportion misconception), a gap two levels down the prerequisite tree. Re-drilling similarity doesn't fix that. Students and teachers need to see the chain from symptom to cause.

## What we built

A complete, working, local-first web app (React + TypeScript), not a mockup.

1. **Adaptive diagnostic that asks "why".** It starts at the target concept. A miss queues the concept's prerequisites. An answer matching a known misconception queues a second, different item to tell a slip from a pattern. A correct guess gets a confirmation item. Every question shows the reason it was chosen. The report names root-cause chains (e.g. *Similarity → Dilations → Proportions*).
2. **Misconception Lab.** It separates a **single slip** from a **recurring pattern**, using explicit thresholds: 2 or more distinct questions, and at least 34% of opportunities. Each finding lists every supporting answer, with the likely thinking, the correct idea, a contrast, a targeted activity with an interactive visualization, and a review item. Patterns move through *resolving* to *resolved*.
3. **Knowledge Map.** An interactive prerequisite graph colored by mastery status. Selecting a concept traces its prerequisite trail and highlights weak links. The side panel explains, in plain language, why this concept may be difficult *for this student*.
4. **Learning Path.** Generated from the graph and the evidence: unmastered goals, recurring misconceptions and faded concepts pull in their weak prerequisites. Steps are ordered by what they unblock, never before their own prerequisites, and packed into days. Reordering is validated against the graph.
5. **Study Studio, Practice Arena, Analytics.** Interactive lessons with progressive hints and an honest self-check (we don't pretend to grade free text). Six practice modes with adaptive difficulty and a stated reason per item. Seven charts, each with a table view.

## What makes it different

- **Transparent by construction.** The mastery estimate is a Beta posterior with published weights, and *Settings → How mastery works* lists every rule. Each concept shows its evidence trail. No black-box model.
- **Slip vs. pattern.** One wrong answer is never labelled a misconception. That distinction is central, and the thresholds are visible.
- **Root cause, not symptom.** Diagnostics, map, path and lessons share one prerequisite graph and one evidence log, so the explanation is the same everywhere.
- **Private.** No account, no server and no AI calls. Data stays in the browser and can be exported as JSON.

## Evidence it works (and its limits)

- 51 automated tests: content integrity (no cycles, every misconception detectable), the mastery model, misconception detection, diagnostic, path, practice, grading.
- A **reproducible synthetic evaluation** (`npm run evaluate`): 8 simulated students with known hidden gaps, 10 seeds each. Misconception recall 57/70 (81%), **0 false alarms**, root cause identified 60/70 (86%), and the generated path respected prerequisites 80/80 times.
- These are simulated students. **No real-student study has been run, and we make no claims about learning outcomes.** See EVALUATION.md.

## Demo

Choose *Skip — explore the demo*, then press **Guided demo**. Six steps, about 2 minutes: diagnostic → misconception → map → path → lesson → updated estimates. Script: DEMO_SCRIPT.md.

## Scope and honesty

- The demo student, Maya Chen, is fictional, and her history is scripted.
- The model parameters are reasonable hand-set defaults, not fitted to data.
- CORTEX describes patterns in answers to its own questions. It does not diagnose learning disabilities or any psychological condition.
