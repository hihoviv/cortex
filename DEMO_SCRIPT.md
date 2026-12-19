# Demo Video Script (screen recording, about 2½ minutes)

The video is **optional** for ConstructEd (no minimum or maximum length). This script is for a **screen recording only**: no face, no live presentation. Each scene has an on-screen **caption**. Narration is optional: read the caption aloud, or record without a voice.

## Recording setup (free, built into macOS)

1. Run the app with `npm run build && npm run preview` and open the printed `localhost` link in Chrome. (`npm run dev` also works.)
2. Make the browser window about 1440 × 900 at 100% zoom. Close other tabs, and turn on Do Not Disturb so no notifications appear.
3. On first launch click **"Skip — explore the demo"**. If the app is already set up, use the workspace switcher → *Demo*. Pressing **Guided demo** resets Maya's data to its starting point, so every take starts the same.
4. Press **⌘ Shift 5** → *Record Selected Portion* → drag around the browser window → **Record**. Stop with the button in the menu bar. The file is saved to your Desktop.
5. Add captions in **iMovie** (free): drag in the recording, then use *Titles → Lower Third* for each caption below. Or upload to YouTube and add captions in YouTube Studio's subtitle editor.
6. Keep your name, email, bookmarks and other tabs out of the frame. The app itself needs no personal information.

Do one practice run first. If something goes wrong mid-take, press **Guided demo** again to restart from the beginning.

---

## Scenes

| # | Time | On screen | Caption (and optional narration) |
|---|---|---|---|
| 1 | 0:00–0:12 | Overview page. Move the mouse slowly over the yellow "Demonstration workspace" banner. | **Most practice tools tell students *that* they're wrong. CORTEX works out *why*.** Maya is a fictional 9th-grader who keeps failing triangle similarity. |
| 2 | 0:12–0:20 | Click **Guided demo** (bottom of the sidebar). Maya's diagnostic opens. | **Step 1: a short adaptive diagnostic.** Every question says why it was chosen. |
| 3 | 0:20–0:45 | Click **Auto-play Maya's answers** and let it run. Pause on a "Why this question" line after a wrong answer. | **After a miss, CORTEX checks the prerequisites underneath: dilations, then proportions.** When an answer matches a known misconception, it asks a *different* question to tell a slip from a pattern. |
| 4 | 0:45–1:00 | When the reflection screen appears, click **See results**. Hover the root-cause chain *Triangle Similarity → Dilations → Ratios & Proportions*. | **The problem isn't similarity. It's proportional reasoning, two levels down.** |
| 5 | 1:00–1:18 | Click **Next** in the demo panel to open the Misconception Lab. Scroll slowly through the evidence and the activity. | **One wrong answer is never called a misconception.** This one appeared on 2 different questions, so it's marked *recurring*, with every answer behind it listed. |
| 6 | 1:18–1:32 | **Next** → Knowledge Map. Let the traced edges show, then click the Ratios & Proportions node. | **The knowledge map traces prerequisites and highlights the weak link.** |
| 7 | 1:32–1:46 | **Next** → Learning Path. Point at the reason under the first step. Try moving a later step up to show it refuses. | **The plan starts at the root cause, explains every step, and keeps prerequisites first.** |
| 8 | 1:46–2:08 | **Next** → Lesson. Click the **Explore** tab and drag the visualization's slider. Then open **Check** and press **Fill Maya's answer** → **Check answer**, twice. | **Targeted lessons: interactive visualizations, step-by-step hints, and an honest self-check for explanations.** |
| 9 | 2:08–2:20 | **Next** → Overview. Show the "What changed during this demo" banner. | **Every answer updates the same evidence, so the estimates, the map and the plan stay consistent.** |
| 10 | 2:20–2:35 | Click **Finish**. Open **Settings** and scroll to *How mastery works*. | **Every rule is visible. No account, nothing leaves the browser, no AI at runtime.** Tested on simulated students only; no real-student study yet. |

**End card (3 s):** "CORTEX: find the gap behind the wrong answer." Add the GitHub link if the repository is public.

## Notes

- If you skip the auto-play, step 2 of the demo panel says the pattern hasn't repeated yet. That's correct behavior, but it weakens the story, so let the auto-play run.
- The arrow button on the demo panel minimizes it if it covers something you want to show.
- Keep the honesty line in scene 10. The evaluation uses simulated students only, and the video shouldn't imply otherwise.
- Still images for the Devpost gallery are in `docs/screenshots/`. Regenerate them with `npm run screenshots` while `npm run preview` is running.
