# Data Model — the contract

Everything in Jury.exe is either **authored content** (a case, written as data) or
**runtime state** (what the engine tracks while you play). Freeze these types early.
Once they exist, the writer authors cases against them and the programmers build the
engine against them **at the same time** — neither has to wait for the other.

Put the content types in `src/types/case.ts` and the runtime types in
`src/types/state.ts`. Put an example case in `src/content/cases/mvp.ts` (or `.json`).

---

## 1. Authored content

A **case** is one self-contained trial. The MVP ships exactly one.

```ts
// src/types/case.ts

export interface CaseFile {
  id: string;
  title: string;
  synopsis: string;              // shown on the story-synopsis screen
  suspects: Suspect[];
  witnesses: Witness[];
  evidence: EvidenceItem[];
  testimonies: Testimony[];
  scenes: Scene[];               // the state-machine nodes
  startSceneId: string;
  truth: CaseTruth;              // the "answer key" used to score the verdict
}

export interface Suspect {
  id: string;
  name: string;
  portrait?: string;             // asset key, e.g. "portraits/suspect_a"
  description: string;
}

export interface Witness {
  id: string;
  name: string;
  portrait?: string;
  role: string;                  // "eyewitness", "detective", "expert", ...
  bio: string;
  baselineCredibility: number;   // 0–100, the "true" credibility for scoring
  biasNotes?: string;            // author-only note on why this witness is biased
}

export type EvidenceType =
  | 'witness_statement'
  | 'security_footage'
  | 'text_message'
  | 'court_document'
  | 'police_report'
  | 'photo'
  | 'physical_item';

export interface EvidenceItem {
  id: string;
  name: string;
  type: EvidenceType;
  summary: string;               // one-line, shown on the evidence board
  detail: string;                // full text shown when opened
  imageAsset?: string;           // asset key for footage/photos
  tags: string[];                // e.g. ["timeline", "alibi"] — used for filtering & hints
  reliability?: number;          // 0–100 author hint; drives "is this trustworthy?" scoring
}
```

### Testimony and the core mechanic

A **Testimony** is an ordered list of **Statements** a witness makes. Each statement
can be *pressed* (ask a follow-up → extra info) or *contradicted* (present a piece of
evidence that disproves it). Presenting the right evidence against the right statement
is the heart of the game.

```ts
export interface Testimony {
  id: string;
  witnessId: string;
  statements: Statement[];
}

export interface Statement {
  id: string;
  text: string;
  pressResponse?: string;              // shown when the player "presses" this statement
  contradictedByEvidenceIds: string[]; // presenting any of these here = correct
  onContradiction: Effect[];           // what happens on a correct contradiction
  onWrongPresent?: Effect[];           // penalty when the player presents wrong evidence
  biasFlagCorrect?: boolean;           // true if flagging bias on this statement is right
}
```

### Effects — the only verbs that change state

Content never mutates state directly. It emits **Effects**, and the engine's reducer
is the single place that applies them. This keeps authoring declarative and the engine
testable. Add new effect kinds here as needs appear.

```ts
export type Effect =
  | { kind: 'adjustConfidence'; target: string; delta: number }  // target = suspectId | theoryId
  | { kind: 'adjustVector'; vector: string; delta: number }      // §2.1 independent case vectors
  | { kind: 'adjustStanding'; delta: number }                    // §3.2 standing with the room
  | { kind: 'unlockEvidence'; evidenceId: string }
  | { kind: 'unlockTimeline'; entryId: string }                  // trails the code: was missing
  | { kind: 'revealStatement'; statementId: string }
  | { kind: 'addNote'; text: string }
  | { kind: 'setFlag'; flag: string; value: boolean }
  | { kind: 'goToScene'; sceneId: string };
```

> `adjustVector` and `adjustStanding` were added with the technical-audit roadmap. See
> `src/types/case.ts` for the authoritative union — this doc trails the code, and the code is
> the contract.

### Scenes — the state-machine nodes

Each scene is one node the player moves through. `next` (or an Effect's `goToScene`)
defines the transitions. Keep transitions in data, not hard-coded in components.

```ts
export type Scene =
  | CourtroomScene
  | EvidenceReviewScene
  | CrossExaminationScene
  | DeliberationScene
  | VerdictScene
  | DashboardScene;

interface SceneBase {
  id: string;
  next?: string;                 // default transition when the scene completes
}

export interface CourtroomScene extends SceneBase {
  type: 'courtroom';
  speakerId?: string;            // witnessId or suspectId for the portrait
  lines: string[];              // dialogue shown in sequence
}

export interface EvidenceReviewScene extends SceneBase {
  type: 'evidence_review';
  prompt: string;
  evidenceIds: string[];         // which items are available to inspect here
}

export interface CrossExaminationScene extends SceneBase {
  type: 'cross_examination';
  testimonyId: string;
  allowBiasFlag: boolean;
  // NB: `allowCredibilityRating` was removed (§3.1 dead-code purge) — credibility is rated in
  // the dedicated `witness_assessment` scene. The full Scene union in code also includes
  // `cutscene`, `case_board`, `choice`, `jury_question`, `witness_assessment`, `balance`,
  // `vote`, and `reveal` — this doc lists only the originals; see `src/types/case.ts`.
}

export interface DeliberationScene extends SceneBase {
  type: 'deliberation';
  mode: 'scripted' | 'ai';       // scripted fallback ships in MVP; ai is Phase 3
  scriptedLines?: string[];      // used when mode === 'scripted'
  prompt?: string;               // seed sent to the AI when mode === 'ai'
}

export interface VerdictScene extends SceneBase {
  type: 'verdict';
  options: VerdictOption[];      // e.g. Guilty / Not Guilty per suspect
}

export interface VerdictOption {
  id: string;
  label: string;
  suspectId: string;
  verdict: 'guilty' | 'not_guilty';
}

export interface DashboardScene extends SceneBase {
  type: 'dashboard';             // the final report screen
}
```

### The answer key

`CaseTruth` is how the game scores you. It never appears in the UI directly — the
dashboard compares the player's run against it.

```ts
export interface CaseTruth {
  correctVerdict: { suspectId: string; verdict: 'guilty' | 'not_guilty' }[];
  requiredContradictions: string[];   // statementIds a careful juror should find
  reliableEvidenceIds: string[];      // evidence a good juror should trust
  misleadingEvidenceIds: string[];    // evidence a good juror should distrust
  biasedWitnessIds: string[];         // witnesses whose bias should be flagged
  verdictRubric?: {                   // §2.1 — structured (vector-based) verdict, optional
    acquitWhen?: { vector: string; atLeast: number }[];
    convictWhen?: { vector: string; atLeast: number }[];
  };
}
```

---

## 2. Runtime state

One object, owned by the store, mutated only through the reducer.

```ts
// src/types/state.ts

export interface Note {
  id: string;
  text: string;
  auto: boolean;                 // true if added by an Effect, false if typed by the player
}

export interface Metrics {
  wrongPresents: number;
  pressesUsed: number;
  hintsUsed: number;
}

export interface GameState {
  caseId: string;
  currentSceneId: string;
  discoveredEvidence: string[];        // evidenceIds the player has unlocked
  unlockedTimeline: string[];          // timeline entryIds established in play
  notes: Note[];
  credibilityRatings: Record<string, number>; // witnessId -> player's 0–100 rating
  contradictionsFound: string[];       // statementIds correctly contradicted
  biasFlags: Record<string, boolean>;  // statementId -> flagged?
  confidence: Record<string, number>;  // target -> 0–100 (suspects & theories)
  flags: Record<string, boolean>;      // arbitrary story flags
  metrics: Metrics;

  // --- Fields that postdate the original doc (now reconciled — §2.4). The type in
  //     src/types/state.ts is the contract; this block mirrors it. ---
  revealedStatements: string[];        // statementIds the `revealStatement` Effect exposed
  verdicts: Record<string, VerdictChoice>;     // suspectId -> player's verdict
  statementIndex: Record<string, number>;      // testimonyId -> cross-exam cursor
  choices: Record<string, string>;             // sceneId -> chosen optionId (jury room / delib)
  questionsAsked: string[];                     // jury-question option ids spent
  initialVote?: BallotChoice;                   // the pre-deliberation ballot
  leadsTaken: string[];                         // case-board leads spent, in order
  missedStatements: string[];                   // lines whose objection window closed unchallenged
  caseVectors: Record<string, number>;          // §2.1 — independent, unclamped case vectors
  standing: number;                             // §3.2 — 0–100 standing with the room
}
```

### Final report (derived, not stored)

Computed from `GameState` + `CaseTruth` when the player reaches the dashboard.

```ts
export interface FinalReport {
  verdictCorrect: boolean;
  contradictionsFound: number;
  contradictionsTotal: number;
  biasAccuracy: number;                // 0–1: flagged the right witnesses?
  credibilityAccuracy: number;         // 0–1: ratings vs. baselineCredibility
  trustedMisleadingEvidence: string[]; // evidence they should have distrusted
  missedEvidence: string[];            // reliable evidence they never trusted/used
  wrongPresents: number;
  summary: string;                     // one-paragraph narrative verdict
}
```

---

## 3. Worked micro-example

A one-statement slice showing how it fits together. This is enough to build and test
the whole core loop before the full case exists.

```ts
const statement: Statement = {
  id: 'stmt_saw_at_9pm',
  text: 'I saw the defendant leave the building at exactly 9 PM.',
  pressResponse: 'I checked my watch — it was 9 PM on the dot.',
  contradictedByEvidenceIds: ['ev_lobby_footage'], // footage timestamped 8:15 PM
  onContradiction: [
    { kind: 'adjustConfidence', target: 'suspect_a', delta: -20 },
    { kind: 'addNote', text: 'Witness time-of-departure contradicted by lobby footage.' },
    { kind: 'unlockEvidence', evidenceId: 'ev_timeline_gap' },
  ],
  onWrongPresent: [
    { kind: 'adjustConfidence', target: 'suspect_a', delta: 5 }, // small penalty
  ],
  biasFlagCorrect: false,
};
```

---

## Authoring rules (for the writer)

- **IDs are forever.** Use `snake_case`, prefix by type (`ev_`, `stmt_`, `wit_`, `scene_`).
  Renaming an ID breaks every reference to it.
- **Every `contradictedByEvidenceIds` entry must be a real `EvidenceItem.id`.** The
  content-validation script (see the build guide, Phase 1) catches typos at load time.
- **Confidence deltas are your difficulty dial.** Start with ±15–25 for major beats,
  ±5 for minor ones, and tune in playtesting.
- **Assets are referenced by key, never by path.** The audio/art manifest maps keys to
  files, so you can write `portrait: "portraits/suspect_a"` before art exists.
