# CORTEX — Devpost Submission Draft (ConstructEd 2026)

> **Draft for your review.** The sections follow Devpost's standard project form. Paste each one into the matching Devpost field.
> Lines marked **✍️ YOUR WORDS** are where only you can write: your own experience, in your own voice. Fill them in or delete them before submitting.
> Everything else describes only what is built and tested in this repository. Check it against the app before you submit.

**Project name:** CORTEX — Adaptive Learning Intelligence

**Tagline (Devpost "elevator pitch", max 200 characters):**
CORTEX finds *why* a student got a question wrong (a missing prerequisite or a specific misconception) and builds a learning path that starts at the root cause.

**Submission track:** App/Software Development. Thematic tracks: mainly *Understand and Diagnose*, plus *Explain and Explore* and *Support and Empower* (mapped below).

---

## Inspiration

ConstructEd describes the problem directly: grades can look fine while real understanding and college readiness slip, because school rewards correct answers more than reasoning.

The tools students use for practice make this worse. They report *that* an answer is wrong ("62% on Similarity"), not *why*. Here is a common case in 9th-grade geometry. A student keeps failing triangle similarity, but nothing is wrong with their idea of similarity. They scale a ratio by **adding** the same amount to both sides instead of **multiplying** (3:4 becomes 6:7). That is a known misconception in proportional reasoning, sitting two prerequisite levels below the topic they're failing. Giving them more similarity problems doesn't help. They need to find, and fix, the thing underneath.

I wanted to build a tool that does what a good teacher does in a one-on-one session: ask a follow-up question, notice that the same mistake keeps coming back, and go back to the idea that is actually missing.

✍️ **YOUR WORDS:** a sentence or two about your own experience. For example, a time you or a classmate got stuck on a topic because of something earlier that was never really understood.

## What it does

CORTEX is a free web app for middle- and high-school math students (the demo covers Algebra Foundations and Geometry). It runs entirely in the browser: no account, and nothing is uploaded.

It runs one connected loop:

1. **Diagnose.** A short adaptive check (6–10 questions). When the student misses a question, CORTEX doesn't just mark it wrong. It asks about the prerequisites of that concept next. Every question shows *why it was chosen*. The report names a root-cause chain, such as *Similarity → Dilations → Proportions*.
2. **Explain the mistake.** Wrong answer choices are written to match specific, well-known misconceptions. CORTEX keeps a **single slip** separate from a **recurring pattern**: one wrong answer is never called a misconception. A pattern needs at least two different questions *and* at least 34% of the chances to show it. The Misconception Lab shows the likely thinking, the correct idea, every answer behind the judgement, and a targeted activity.
3. **Find the gap.** An interactive **Knowledge Map** of 29 concepts, linked by prerequisites and colored by mastery. Selecting a concept traces its prerequisites back to the weakest link.
4. **Plan.** A **Learning Path** built from the map and the evidence. It starts at the root cause, explains every step, and won't let you move a topic ahead of its own prerequisites.
5. **Learn.** Lessons with worked examples, **8 interactive visualizations** (for example, sliders that show adding vs. multiplying when scaling a ratio), check questions with step-by-step hints, and an "explain it yourself" step. There are also flashcards, notes, and a Practice Arena with six modes.
6. **Re-measure.** Every answer updates the same evidence log, so mastery estimates, the map, the path and the analytics stay consistent with each other.

Mastery estimates are **explainable**. Each one comes with its evidence and a plain-language range. Settings → *How mastery works* lists every rule and number the app uses.

A built-in **demo workspace** follows *Maya Chen*, a **fictional** 9th-grader, and includes a 6-step guided walkthrough of about 2 minutes. All her data is labelled as scripted example data.

**How it maps to the three thematic tracks**

| Track | Where CORTEX does it |
|---|---|
| Understand and Diagnose (main focus) | Adaptive prerequisite diagnostic, misconception detection (slip vs. pattern), knowledge graph, root-cause chains |
| Explain and Explore | Lessons, 8 interactive math visualizations, misconception-specific activities that contrast the wrong idea with the right one |
| Support and Empower | A plan that says *why* each step matters, confidence ratings that flag "sure but wrong" answers, progressive hints instead of answers, an honest self-check for explanations, spaced review |

## How we built it

**Stack:** React 18, TypeScript, Vite, Tailwind CSS, React Flow (knowledge map), Recharts (analytics), Framer Motion, Lucide icons, IndexedDB via idb-keyval (local storage), and Vitest (tests). Everything is free and open source. There is no backend, no paid API, and no AI model at runtime.

**Architecture:** the app stores one thing, a log of every answer (the "evidence log"). Everything else is *computed* from that log: mastery, misconceptions, the path and the charts. That's why the pages can't disagree with each other. The educational logic lives in small, separately tested modules (`src/engine/`):

- **Mastery model.** A Bayesian (Beta) estimate per concept. Each answer counts more or less depending on its difficulty, whether hints were used, the student's confidence and how recent it is. "Mastered" requires a high estimate, a high *lower bound* and at least 4 answers, so two lucky guesses can't count. Memory fade is estimated with a simple forgetting curve.
- **Misconception detector.** Tracks each misconception through four states: *single slip* → *recurring* → *resolving* → *resolved*, using fixed, published thresholds.
- **Adaptive diagnostic.** A queue of questions. A miss adds the concept's prerequisites. A misconception-matching answer adds a second, different question to tell a slip from a pattern. A correct but unsure answer gets a confirmation question.
- **Path generator.** Ranks concepts by gap size, how much they unlock and recurring patterns. It orders them so prerequisites always come first and packs them into daily sessions.

**Content:** 3 subjects (Algebra Foundations and Geometry, plus a small World History module that shows the engine isn't math-specific), 29 concepts, 97 questions and 22 documented misconceptions. Automated tests check the content itself: the prerequisite graph has no cycles, every answer key is consistent, and every misconception can actually be detected.

**Design process:** I started from the student journey (diagnose → explain → plan → learn → re-measure) and cut any feature that didn't serve it. The model rules were written down as tests before tuning, for example "two correct answers must not reach *mastered*". The full guided demo was clicked through repeatedly in a browser to find problems.

✍️ **YOUR WORDS:** how you worked: what you decided, what you changed after testing, what you'd do differently.

## Challenges we ran into

These all happened during development (details in the git history and EVALUATION.md):

- **Telling a slip from a pattern.** Labelling a student from one wrong answer would be unfair and often wrong. Requiring a pattern across *different* questions solved that, but it means the diagnostic has to ask a deliberate follow-up question. That is a trade-off against keeping the check short.
- **The evaluation exposed real weaknesses.** Two geometry misconceptions shared the same questions, so choosing one distractor hid the other: recall for that simulated student was only 11/20. And the 10-question limit sometimes stopped the diagnostic before it reached the true root cause (6/10 for one simulated student). Both are documented rather than hidden.
- **Content errors.** The automated content checks caught mistakes in the written questions, including a triangle whose measurements were inconsistent and misconception tags attached to *correct* solution steps.
- **Grading explanations honestly without AI.** Free-text answers can't be reliably graded by simple rules. Rather than fake it, CORTEX saves the explanation and uses a self-check list that the student fills in.
- **Demo bugs found by clicking through.** The guided-demo panel covered the lesson's buttons, and the first fix didn't work on short pages. Skipping the diagnostic made step 2's text contradict the screen. Splitting the app into smaller files for faster loading introduced a risk of a blank page if a file failed to load, so I added automatic recovery.

✍️ **YOUR WORDS:** any challenge that was personal to you (learning a tool, managing time, deciding scope).

## Accomplishments that we're proud of

- The whole loop works end to end: a diagnostic answer can create a misconception finding, which reshapes the knowledge map and the learning path, which leads to a lesson, whose answers update the estimates again.
- **Zero false alarms** in the synthetic evaluation: a student who knows everything is never told they have a misconception.
- Every number the app shows can be explained. There are no hidden scores, and the rules are listed inside the app.
- **51 automated tests** pass, and the evaluation is reproducible with one command (`npm run evaluate`).
- It's private by design: no account, no server, no tracking, and data can be exported or deleted at any time.

✍️ **YOUR WORDS:** what you personally are proudest of.

## What we learned

- Writing the rules down first made the system easier to check and to explain. When a rule is a test, you can't quietly break it.
- A synthetic evaluation is valuable for catching logic bugs, but it can't show that students learn more. Being explicit about that line matters.
- Good wrong-answer choices carry most of the diagnostic power. The quality of the questions limits everything else.
- Testing the actual demo, click by click, finds problems that unit tests miss.

✍️ **YOUR WORDS:** what *you* learned: about education, programming, or working with an AI coding assistant.

## What's next for CORTEX

A realistic order (full list in ROADMAP.md):

1. **Test with real students, with consent.** Start by asking math teachers to review the content and misconceptions, then run a small, consented pilot. Use anonymized answer data to fit the model's parameters instead of hand-setting them.
2. **Better questions.** More items, and items that isolate each misconception (the evaluation's main weakness).
3. **A content editor,** so teachers can add concepts, questions and misconceptions, checked by the same tests.
4. **An optional teacher view** that combines exports students choose to share, still without a central server.
5. **Accessibility audit** with screen-reader users, plus text descriptions of each visualization.

## Built With

`react` · `typescript` · `vite` · `tailwindcss` · `react-flow` (@xyflow/react) · `recharts` · `framer-motion` · `lucide` · `indexeddb` (idb-keyval) · `vitest` · `jsdom` · `html` · `css`

## Evaluation

**What was tested.** The educational algorithms were tested on **simulated students**, not real ones. Eight simulated students each have hidden knowledge gaps and misconceptions defined in code. They take the real adaptive diagnostic, answering with deliberate randomness (they sometimes miss things they know and sometimes don't show a misconception they hold). There are 10 seeded runs each, 80 in total, reproducible with `npm run evaluate`.

| Measure | Result |
|---|---|
| Misconceptions detected (when the diagnostic offered a chance) | 57 / 70 (81%) |
| False alarms (misconception reported that the student doesn't hold) | 0 |
| Expected root cause identified | 60 / 70 (86%) |
| Learning path put prerequisites before targets | 80 / 80 |

**What this shows:** the parts of the system agree with each other. A planted gap is usually traced to its root, and a single wrong answer isn't escalated into a false finding.

**What remains unverified:** whether any of this helps real students. The simulated students follow the same assumptions the engine was built on, so real-world accuracy would likely be lower. **No study with real students has been run, and CORTEX makes no claims about learning outcomes.** It describes answer patterns in its own questions. It does not diagnose learning disabilities or any other condition. The model parameters are reasonable hand-set defaults, not fitted to data. Full method and limitations: EVALUATION.md.

## AI Disclosure

ConstructEd permits AI coding assistants and encourages disclosure.

CORTEX was built with **Claude Code** (Anthropic's AI coding assistant) acting as the main implementer. I wrote the product specification, made the key decisions (no AI inside the app, a 9th-grade geometry demo student, local-first with free static hosting, and building in phases), and reviewed the results. Claude Code wrote most of the code, the curriculum content (explanations, questions, wrong-answer choices and misconception descriptions), the tests and the documentation drafts, and ran the browser testing.

The app itself uses **no AI at runtime**: every decision comes from documented, deterministic rules. Because the curriculum content was AI-written, it should be reviewed by a math teacher before classroom use. Automated tests check its internal consistency, but they can't confirm teaching quality. Full details: AI_DISCLOSURE.md.

✍️ **YOUR WORDS:** how *you* used the tool: what you asked for, what you changed, what you checked yourself.

---

## Links to add on Devpost

- **GitHub repository:** *(add after you create the public repo; see SUBMISSION_CHECKLIST.md)*
- **Prototype link:** *(optional; add if you deploy, see DEPLOYMENT.md)*
- **Demo video:** *(optional; screen recording with captions, see DEMO_SCRIPT.md)*
- **Image gallery:** screenshots in `docs/screenshots/`
