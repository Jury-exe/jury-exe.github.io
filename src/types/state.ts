// Runtime state. See docs/DATA_MODEL.md §2.
// One object, owned by the store, mutated ONLY through the reducer.

export interface Note {
  id: string;
  text: string;
  auto: boolean; // true if added by an Effect, false if typed by the player
}

export interface Metrics {
  wrongPresents: number;
  pressesUsed: number;
  hintsUsed: number;
}

export type VerdictChoice = "guilty" | "not_guilty";
export type BallotChoice = VerdictChoice | "undecided";

export interface GameState {
  caseId: string;
  currentSceneId: string;
  discoveredEvidence: string[];
  unlockedTimeline: string[];
  notes: Note[];
  credibilityRatings: Record<string, number>; // witnessId -> player's 0-100 rating
  contradictionsFound: string[]; // statementIds correctly contradicted
  biasFlags: Record<string, boolean>; // statementId -> flagged?
  confidence: Record<string, number>; // target -> 0-100
  flags: Record<string, boolean>;
  metrics: Metrics;

  /**
   * Independent case vectors — §2.1. The single `confidence[defendant]` scalar makes gameplay
   * monotonic: every contradiction pushes one number one way, so the game telegraphs its own
   * answer and two different readings of the case collapse to the same band. A vector lets a
   * case track competing structures — e.g. `guilt_evidence` vs `doubt_evidence`, or a
   * `theory_brooks` against a `theory_vale` — so the verdict becomes a judgment over a
   * *structured* case rather than a threshold on one bar. Authors emit `adjustVector`; a case
   * that never does simply leaves this empty and keeps the scalar behaviour.
   */
  caseVectors: Record<string, number>; // vector name -> signed accumulator (unclamped)

  /**
   * The player's standing with the room — §3.2. A wrong objection is supposed to cost
   * something; without a cost the objection puzzle collapses into "try exhibits until one
   * sticks". Starts at 100 and decays on each wrong `PRESENT_EVIDENCE`. Surfaced in the debrief.
   */
  standing: number; // 0-100

  // --- Fields beyond DATA_MODEL.md §2 ---
  // The doc's GameState has no home for these, but the engine cannot work without them:
  //   revealedStatements -> the `revealStatement` Effect had nowhere to write.
  //   verdicts           -> FinalReport.verdictCorrect compares against a player verdict
  //                         that the doc never stored.
  //   statementIndex     -> cross-examination needs a cursor per testimony.
  //   choices            -> jury-room and deliberation positions must outlive the scene
  //                         that asked for them; the other jurors read them back at the end.
  //   questionsAsked     -> the judge allows only some questions; which ones is a score.
  //   initialVote        -> the ballot before deliberation, shown back at the reveal.
  // Fold these back into DATA_MODEL.md so the doc and the code stay one contract.
  revealedStatements: string[];
  verdicts: Record<string, VerdictChoice>; // suspectId -> player's verdict
  statementIndex: Record<string, number>; // testimonyId -> current statement cursor
  choices: Record<string, string>; // sceneId -> chosen optionId
  questionsAsked: string[]; // jury question option ids
  initialVote?: BallotChoice;

  /**
   * Case-board leads the player has spent, in the order they were taken. This is the whole
   * memory of the non-linear layer: the board reads it to grey out what is done and to count
   * remaining sessions, and the debrief reads it to tell the player which threads they never
   * pulled — the leads NOT in this list are as much a result as the ones that are.
   */
  leadsTaken: string[];

  /**
   * Statements whose objection window closed with the player still holding their tongue.
   *
   * Cross-examination runs on a clock now: sworn testimony does not wait to be read. A line
   * that goes by unchallenged is on the record, and a contradiction the player had the
   * evidence for but did not raise in time is gone — which is what makes raising one feel
   * like anything. Recorded rather than merely absent so the debrief can name the specific
   * lines that got past them.
   */
  missedStatements: string[];
}

/** Derived from GameState + CaseTruth at the dashboard. Never stored. */
export interface FinalReport {
  verdictCorrect: boolean;
  contradictionsFound: number;
  contradictionsTotal: number;
  biasAccuracy: number; // 0-1
  credibilityAccuracy: number; // 0-1
  trustedMisleadingEvidence: string[];
  missedEvidence: string[];
  wrongPresents: number;
  questionsAsked: number;
  doubt: number; // 0-100: the case for reasonable doubt the player actually built
  summary: string;
}
