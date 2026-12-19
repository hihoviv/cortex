# Demo Script (about 2 minutes)

**Setup:** run `npm run dev` and open the app. On first launch click **"Skip — explore the demo"**. If the app is already set up, use the workspace switcher → *Demo*. Then click **Guided demo** at the bottom of the sidebar. This resets the demo to its starting state and records the "before" estimates.

The floating panel drives each step. Use **Next** to advance, or the chevron to minimize it.

---

**0:00 — Intro (10 s)**
> "Most tools tell a student *that* they're wrong. CORTEX works out *why*. Meet Maya, a fictional 9th-grader who keeps failing triangle similarity."

**0:10 — Step 1: Diagnostic (30 s)**
The tour opens Maya's *Similarity readiness* check directly. Click **Auto-play Maya's answers**. (If you skip ahead without it, step 2 says honestly that the pattern hasn't repeated yet.)
> "Watch the 'Why this question' line. She misses similarity, so CORTEX checks its prerequisites: dilations, then proportions. Her proportion answer matches a known misconception, so it asks a *second, different* item to tell a slip from a pattern."

After the reflection, click **See results** and point at the root-cause chain: *Similarity → Dilations → Proportions*.

**0:40 — Step 2: Misconception Lab (20 s)**
> "Her additive reasoning ('add the same amount to both sides') was a single slip last week. Now it has appeared on different questions, so it's marked *recurring*, and here is every answer behind that judgement. The likely thinking, the correct idea, and an activity built around it."

Optionally, drag the **Add vs. multiply** slider in the visualization.

**1:00 — Step 3: Knowledge Map (15 s)**
> "The map traces similarity's prerequisites. The weak link, highlighted in red, isn't similarity. It's proportions, two levels down."

**1:15 — Step 4: Learning Path (15 s)**
> "So the path starts with proportions, and every step says why. Try moving similarity above proportions and it refuses: prerequisites first."

**1:30 — Step 5: Lesson (20 s)**
Open **Check** and press **Fill Maya's answer** → **Check answer**, twice.
> "Progressive hints, an interactive explorer, and an explain-it-yourself step with an honest self-check. We don't pretend to grade free text."

**1:50 — Step 6: Overview (10 s)**
> "Every answer updates the same evidence log, so the estimates, map and plan all move together. Here's what changed since the demo started. No account, nothing leaves the browser, and every rule is visible in Settings."

---

**If asked "is it validated?":** "No. The evaluation uses simulated students to test that the algorithms are consistent: 81% misconception recall, zero false alarms, and paths always prerequisite-safe. Real-student evaluation is the next step." (EVALUATION.md)

**Fallbacks:** if the auto-play is interrupted, answer manually: the wrong 'add' option on proportion items reproduces the story. **Settings → Restore demo data** resets everything.
