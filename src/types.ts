// Core domain types for CORTEX. Everything the app displays is derived from
// these records, so they double as the persisted data schema (see SCHEMA_VERSION).

export type SubjectId = 'geometry' | 'algebra' | 'history';

export type VizId =
  | 'angles'
  | 'similarity'
  | 'congruence'
  | 'transformations'
  | 'slope'
  | 'coordinate'
  | 'area'
  | 'proportions';

export interface WorkedExample {
  problem: string;
  steps: string[];
  answer: string;
}

export interface Concept {
  id: string;
  subject: SubjectId;
  title: string;
  /** One-line summary shown in lists and graph tooltips. */
  summary: string;
  /** Full explanation (2–4 short paragraphs, separated by blank lines). */
  explanation: string;
  keyIdeas: string[];
  prerequisites: string[];
  /** 1 (introductory) … 5 (demanding) */
  difficulty: number;
  estMinutes: number;
  workedExample: WorkedExample;
  visualization?: VizId;
  /** Why students commonly find this hard — used in "why is this difficult" panels. */
  difficultyNotes: string;
}

export interface Subject {
  id: SubjectId;
  title: string;
  description: string;
  color: string;
}

export type QuestionType = 'mc' | 'numeric' | 'reasoning' | 'error-analysis';

export interface Choice {
  id: string;
  text: string;
  /** If choosing this distractor is evidence of a known misconception. */
  misconceptionId?: string;
  /** Why someone might pick this choice / why it is wrong (or right). */
  rationale: string;
}

export interface Question {
  id: string;
  conceptId: string;
  type: QuestionType;
  /** 1 foundational, 2 standard, 3 stretch */
  difficulty: 1 | 2 | 3;
  prompt: string;
  /** Optional worked solution shown for error-analysis items. */
  workedSolution?: string[];
  choices?: Choice[];
  /** Choice id for choice-based items, number for numeric items. */
  answer: string | number;
  tolerance?: number;
  unit?: string;
  /** Numeric answers that indicate a misconception (e.g. computed perimeter instead of area). */
  numericMisconceptions?: { value: number; misconceptionId: string; rationale: string }[];
  explanation: string;
  hints: string[];
  diagram?: QuestionDiagram;
}

export type QuestionDiagram =
  | { kind: 'parallel'; highlight: [number, number]; angleLabel?: string }
  | { kind: 'triangles'; small: [number, number, number]; scale: number; labels?: string[] }
  | { kind: 'rect'; w: number; h: number; unit?: string };

export interface Misconception {
  id: string;
  name: string;
  conceptId: string;
  /** What the student is probably thinking. */
  description: string;
  /** The correct idea, phrased to directly contrast the misconception. */
  correctExplanation: string;
  /** A short targeted activity. */
  activity: { title: string; steps: string[]; vizId?: VizId };
  reviewQuestionId: string;
  /** A contrasting pair, e.g. "Corresponding ↔ Alternate interior". */
  contrast?: [string, string];
}

export type Confidence = 1 | 2 | 3; // 1 guessing · 2 somewhat sure · 3 sure

export type EvidenceSource = 'diagnostic' | 'practice' | 'lesson' | 'review';

export interface Evidence {
  id: string;
  ts: number;
  questionId: string;
  conceptId: string;
  correct: boolean;
  confidence: Confidence;
  hintsUsed: number;
  difficulty: 1 | 2 | 3;
  source: EvidenceSource;
  /** Raw response (choice id or number as string). */
  response: string;
  misconceptionId?: string;
  /** Misconceptions this item gave the student an opportunity to show. */
  opportunities: string[];
  sessionId?: string;
}

export type MasteryStatus =
  | 'not-started'
  | 'developing'
  | 'practicing'
  | 'mastered'
  | 'needs-review'
  | 'misconception';

export interface MasteryRecord {
  conceptId: string;
  /** Probability-style estimate that the student has learned the concept (0–1). */
  p: number;
  /** Estimate adjusted for time since last practice. */
  effective: number;
  evidenceCount: number;
  correctCount: number;
  lastTs?: number;
  /** Days until predicted retention falls to ~70 %. */
  stabilityDays: number;
  status: MasteryStatus;
  history: { ts: number; p: number }[];
  /** Plain-language trace of the most recent updates. */
  trace: string[];
}

export type MisconceptionStatus = 'single' | 'recurring' | 'resolving' | 'resolved';

export interface MisconceptionFinding {
  misconceptionId: string;
  conceptId: string;
  occurrences: Evidence[];
  opportunities: number;
  /** Correct answers on opportunity items since the most recent occurrence. */
  correctSinceLast: number;
  status: MisconceptionStatus;
  firstSeen: number;
  lastSeen: number;
  distinctQuestions: number;
}

export type ActivityKind = 'lesson' | 'practice' | 'misconception' | 'review' | 'diagnostic';

export interface PathItem {
  id: string;
  conceptId: string;
  kind: ActivityKind;
  minutes: number;
  reasons: string[];
  priority: number;
  status: 'pending' | 'accepted' | 'done' | 'skipped';
  day: number;
  misconceptionId?: string;
}

export interface LearningPath {
  generatedAt: number;
  items: PathItem[];
  minutesPerDay: number;
  targets: string[];
}

export interface Note {
  id: string;
  conceptId?: string;
  title: string;
  body: string;
  createdAt: number;
  updatedAt: number;
}

export interface DiagnosticResponse {
  questionId: string;
  response: string;
  correct: boolean;
  confidence: Confidence;
  misconceptionId?: string;
  reason: string; // why the engine chose this question
}

export interface DiagnosticRecord {
  id: string;
  startedAt: number;
  finishedAt: number;
  subject: SubjectId;
  focusConcepts: string[];
  responses: DiagnosticResponse[];
  reflection?: { prompt: string; text: string; checklist: string[] };
}

export interface Session {
  id: string;
  kind: 'diagnostic' | 'practice' | 'lesson' | 'flashcards';
  label: string;
  startedAt: number;
  endedAt: number;
  conceptIds: string[];
  questions: number;
  correct: number;
}

export interface AppNotification {
  id: string;
  ts: number;
  title: string;
  body: string;
  read: boolean;
  link?: string;
}

export interface Profile {
  displayName: string;
  gradeLevel: number;
  subjects: SubjectId[];
  goals: string[];
  targetConcepts: string[];
  familiarity: Partial<Record<SubjectId, 0 | 1 | 2>>;
  minutesPerDay: number;
  preferredActivities: string[];
}

export interface FlashcardState {
  box: number; // Leitner box 1–5
  due: number;
}

export interface Workspace {
  id: string;
  name: string;
  kind: 'personal' | 'demo';
  createdAt: number;
  onboarded: boolean;
  profile: Profile;
  evidence: Evidence[];
  sessions: Session[];
  diagnostics: DiagnosticRecord[];
  path: LearningPath | null;
  notes: Note[];
  flashcards: Record<string, FlashcardState>;
  lessons: Record<string, { completedAt?: number; stepsDone: number }>;
  notifications: AppNotification[];
  /** Simulated "now" offset used by the demo workspace; 0 for personal workspaces. */
  clockOffset?: number;
}

export interface AppState {
  schemaVersion: number;
  activeWorkspaceId: string;
  workspaces: Record<string, Workspace>;
  ui: { theme: 'dark' | 'light'; sidebarCollapsed: boolean; reducedMotion: boolean };
}

export const SCHEMA_VERSION = 1;
