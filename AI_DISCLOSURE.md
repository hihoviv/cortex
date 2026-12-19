# AI Disclosure

## How AI was used to build CORTEX

This project was designed and implemented with substantial help from an AI coding assistant (Claude, by Anthropic), working from a written product specification and the decisions of the project's author, a single student developer. The assistant wrote most of the code, the curriculum content (concept explanations, questions, distractors and misconception descriptions), the tests and these documents. The author set the requirements, made the product decisions (no AI at runtime, a 9th-grade geometry demo student, local-first with static hosting, commit-per-phase workflow) and is responsible for the submission.

All AI-written content should be reviewed by a qualified educator before use with students. The math content was checked by automated integrity tests (consistent answers, linked misconceptions, an acyclic prerequisite graph). Several content errors those tests caught were fixed during development, including an inconsistent triangle in an area item, and misconception tags on correct answer steps.

ConstructEd 2026 explicitly permits AI assistants and coding agents and encourages disclosure; this file is that disclosure. Browser testing of the finished app (clicking through every page and the guided demo) was also carried out by the AI assistant, and the bugs it found are described in HACKATHON_SUBMISSION.md under *Challenges*.

## AI inside the product

**None.** CORTEX makes no calls to any AI model or external service at runtime. Every diagnostic decision, mastery estimate, misconception finding and recommendation comes from deterministic, documented rules (see TECHNICAL_ARCHITECTURE.md and *Settings → How mastery works*). Free-text reflections are never analyzed. They are stored locally for the student's own use.

## Data

No student data is sent anywhere. All data stays in the browser's local storage unless the user exports it.

## Claims

- The demo student and her history are fictional and scripted.
- The evaluation uses simulated students only. No user studies, testimonials or real-world results have been collected or are implied.
- CORTEX does not diagnose learning disabilities or psychological conditions.
