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
