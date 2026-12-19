# Roadmap

## Unfinished or simplified in this build (honest list)

- **Not validated with real students.** Mastery and detection parameters are hand-set; see EVALUATION.md.
- **Small content set:** 29 concepts and 97 questions. Diagnostics can reuse items across runs, and estimates rest on few observations.
- **Free-text answers are not graded.** "Reasoning" items are multiple choice, and explanations are self-assessed with a checklist.
- **No teacher or class view.** CORTEX is single-learner, single-device. Sync between devices is manual (JSON export/import).
- **No end-to-end tests.** The UI was checked manually in the browser. The engines have 51 automated tests.
- **Charting library loads up front.** Pages load on demand, but the Overview's chart library (~140 KB gzipped) is part of the first load.
- The history module is a deliberately small proof that the engines are subject-agnostic. It has no visualizations.
- Learning-path reordering uses up/down buttons rather than drag-and-drop.

## Next

1. **Calibrate on real data, with consent.** Fit the evidence weights and thresholds from anonymized response logs, and replace the hand-set parameters with fitted ones plus reported uncertainty.
2. **Item-level psychometrics.** Estimate item difficulty and discrimination instead of using the authored 1–3 difficulty. Use information-based item selection in the diagnostic.
3. **Content authoring tool.** An in-app editor for concepts, items and misconceptions that runs the same integrity checks as the test suite.
4. **Partial knowledge.** Model sub-skills within a concept, so "knows the rule but misapplies it" is distinguishable.
5. **Teacher view (opt-in, local-first).** Aggregate misconception patterns across a class from student-shared exports, without a central server.
6. **Optional AI assistance, off by default.** For example, drafting new distractor items for human review, or an explanation-feedback hint with clear consent and no student data sent without opt-in.
7. **Accessibility audit** with screen-reader users, plus text alternatives describing each visualization's state.
8. Playwright end-to-end tests of the guided tour, and loading the chart library only when a chart scrolls into view.
