// Authored content types. See docs/DATA_MODEL.md §1 — this file IS the contract.
// Changing a type here changes what the writer may author. Do it deliberately.

export interface CaseFile {
  id: string;
  title: string;
  synopsis: string;
  charge: string;
  cast: Character[];
  jurors: Juror[];
  suspects: Suspect[];
  witnesses: Witness[];
  evidence: EvidenceItem[];
  timeline: TimelineEntry[];
  testimonies: Testimony[];
  documents?: CaseDocument[];
  evidenceRelationships?: EvidenceRelationship[];
  witnessQuestions?: WitnessQuestion[];
  theorySeeds?: CaseTheorySeed[];
  deliberationArguments?: DeliberationArgument[];
  gameplayScript?: GameplayScriptScene[];
  scenes: Scene[];
  startSceneId: string;
  truth: CaseTruth;
}

/**
 * Anyone who can speak a line. Witnesses and suspects are cast members too and share
 * their ids with the roster, so a DialogueLine only ever needs one lookup.
 */
export interface Character {
  id: string;
  name: string;
  role: string;
  /** Drives the placeholder portrait colour and the courtroom seating label. */
  side: "bench" | "prosecution" | "defense" | "witness" | "jury" | "court";
  portrait?: string;
}

export interface Juror {
  id: string;
  name: string;
  seat: number;
  leaning: string;
  /** Doubt (0-100) this juror needs before voting not guilty. The player is not one. */
  acquitThreshold: number;
  acquitLine: string;
  convictLine: string;
}

export interface Suspect {
  id: string;
  name: string;
  portrait?: string;
  description: string;
}

export interface Witness {
  id: string;
  name: string;
  portrait?: string;
  role: string;
  bio: string;
  baselineCredibility: number;
  biasNotes?: string;
}

export type EvidenceType =
  | "witness_statement"
  | "security_footage"
  | "text_message"
  | "court_document"
  | "police_report"
  | "photo"
  | "physical_item";

export interface EvidenceItem {
  id: string;
  name: string;
  type: EvidenceType;
  summary: string;
  detail: string;
  imageAsset?: string;
  tags: string[];
  reliability?: number;
}

export type DocumentFieldType =
  | "person"
  | "date"
  | "time"
  | "location"
  | "claim"
  | "evidenceId"
  | "measurement"
  | "ordinary";

export interface DocumentField {
  id: string;
  label?: string;
  text: string;
  fieldType: DocumentFieldType;
  relatedEntityIds?: string[];
}

export interface CaseDocument {
  id: string;
  evidenceId?: string;
  title: string;
  documentType: EvidenceType | "court_instruction" | "testimony_excerpt";
  summary: string;
  fields: DocumentField[];
}

export type RelationshipClassification =
  | "contradiction"
  | "minor_inconsistency"
  | "corroboration"
  | "compatible"
  | "missing_context"
  | "cannot_determine";

export interface EvidenceRelationship {
  id: string;
  leftFieldId: string;
  rightFieldId: string;
  acceptedClassifications: RelationshipClassification[];
  explanation: string;
  significance: "minor" | "moderate" | "major";
  unlocks?: string[];
}

export interface WitnessQuestion {
  id: string;
  witnessId: string;
  prompt: string;
  response: string;
  requiredDiscoveryIds?: string[];
  cost?: number;
  revealsDocumentIds?: string[];
  revealsFieldIds?: string[];
}

export interface CaseTheorySeed {
  id: string;
  title: string;
  summary: string;
}

export interface DeliberationArgument {
  id: string;
  jurorId: string;
  claim: string;
  evidenceIds: string[];
  weakness: "missing_assumption" | "contradicts_timeline" | "stricken_reliance" | "unsupported" | "sound";
  responseHint: string;
}

export type GameplayPieceLane = "confirmed" | "uncertain" | "discard";

export interface GameplayTimelinePiece {
  id: string;
  label: string;
  time?: string;
  lane: GameplayPieceLane;
  detail?: string;
}

export interface GameplayFlagTask {
  target: string;
  flag: "Contradiction" | "Unsupported" | "Uncertain";
  detail: string;
}

export interface GameplayConnectionTask {
  from: string;
  to: string;
  relationship:
    | "Supports"
    | "Conflicts with"
    | "Creates opportunity"
    | "Depends on"
    | "May have influenced"
    | "Creates capability"
    | "Provides an innocent explanation"
    | "May have shaped"
    | "Keeps alternative opportunity open";
  limit?: string;
}

export interface GameplayConnectionPair {
  from: string;
  to: string;
}

export interface GameplayTimelineOrderTask {
  ids: string[];
}

export interface GameplayScriptScene {
  id: string;
  title: string;
  phase?: string;
  witnessId?: string;
  lines: DialogueLine[];
  requiredEvidenceIds: string[];
  optionalEvidenceIds?: string[];
  timelinePieces?: GameplayTimelinePiece[];
  timelineOrderTask?: GameplayTimelineOrderTask;
  flagTask?: GameplayFlagTask;
  connectionTask?: GameplayConnectionTask;
  connectionTasks?: GameplayConnectionTask[];
  puzzle?: string;
  deduction: string;
  unlockedQuestion?: string;
}

/** The juror's timeline tool. Entries are authored; the player unlocks them by playing. */
export interface TimelineEntry {
  id: string;
  time: string;
  text: string;
  /** Which account an entry comes from — the timeline is not neutral ground. */
  source: "prosecution" | "defense" | "record" | "disputed";
}

export interface Testimony {
  id: string;
  witnessId: string;
  statements: Statement[];
}

export interface Statement {
  id: string;
  text: string;
  pressResponse?: string;
  contradictedByEvidenceIds: string[];
  onContradiction: Effect[];
  onWrongPresent?: Effect[];
  biasFlagCorrect?: boolean;
  /**
   * Misleading exhibits this contradiction defuses. Exhibits unlock the moment they are
   * shown in court, so merely holding one proves nothing — seeing through it is the score.
   */
  debunks?: string[];
}

/** The only verbs that change state. Content emits these; the reducer applies them. */
export type Effect =
  | { kind: "adjustConfidence"; target: string; delta: number }
  // §2.1 — push an independent, named case vector (guilt vs doubt, competing theories). Unlike
  // `adjustConfidence` this is not a single monotonic guilt meter; a case can move several.
  | { kind: "adjustVector"; vector: string; delta: number }
  // §3.2 — change the player's standing with the room (wrong objections cost it).
  | { kind: "adjustStanding"; delta: number }
  | { kind: "unlockEvidence"; evidenceId: string }
  | { kind: "unlockTimeline"; entryId: string }
  | { kind: "revealStatement"; statementId: string }
  | { kind: "addNote"; text: string }
  | { kind: "setFlag"; flag: string; value: boolean }
  | { kind: "goToScene"; sceneId: string };

export type Scene =
  | CutsceneScene
  | CaseBoardScene
  | CourtroomScene
  | EvidenceReviewScene
  | CrossExaminationScene
  | ChoiceScene
  | JuryQuestionScene
  | WitnessAssessmentScene
  | BalanceScene
  | VoteScene
  | DeliberationScene
  | VerdictScene
  | RevealScene
  | DashboardScene;

export type SceneType = Scene["type"];

interface SceneBase {
  id: string;
  /** Scene label. Keep it short — it is the player's sense of place. */
  title: string;
  next?: string;
}

export interface DialogueLine {
  /** A cast id, or omitted for stage direction / narration. */
  speakerId?: string;
  text: string;
  /** Source ids for desk pieces introduced alongside this line. */
  revealsPieceIds?: string[];
  /** Source ids that must be placed before this line can advance. */
  requiresPlacedPieceIds?: string[];
  /** Timeline source ids that must be stacked in order before this line can advance. */
  requiresTimelineOrderIds?: string[];
  /** Source id pairs that must be joined with red string before this line can advance. */
  requiresConnectionPairs?: GameplayConnectionPair[];
  /** Renders as stage direction rather than speech. */
  action?: boolean;
  /** Pauses on this line and asks the player to judge whether it should be flagged. */
  requiresReview?: boolean;
  /** The expected resolution when this line pauses for review. */
  reviewAnswer?: "clear" | "flag";
}

/**
 * A directed, non-interactive beat: the game takes the camera away from the player for a few
 * shots. Used at act breaks — the arrest, the recess, the walk to the jury room.
 *
 * A shot is one composed frame plus one line. The `frame` names a staged composition the
 * renderer knows how to draw (see components/art/CutsceneFrame.tsx); content never specifies
 * geometry, only which shot it wants, so the art can be redrawn without touching any case.
 */
export type CutsceneFrameId =
  | "gavel" // hard cut to the gavel coming down — the act-break punctuation
  | "street" // exterior, rain, streetlight
  | "door" // a door at the end of a lit corridor
  | "figure" // a lone staged silhouette, lit from behind
  | "exhibit" // an object under a hard interrogation lamp
  | "clock" // time passing
  | "room"; // the empty courtroom, held

export interface CutsceneShot {
  id: string;
  frame: CutsceneFrameId;
  /** A cast id to stage in the frame. Renders as a silhouette — never a rendered face. */
  speakerId?: string;
  text: string;
  /** Renders as a narration card rather than as spoken dialogue. */
  caption?: boolean;
}

export interface CutsceneScene extends SceneBase {
  type: "cutscene";
  shots: CutsceneShot[];
  onEnter?: Effect[];
}

/**
 * The investigation hub: the corkboard the juror keeps between court sessions. Rather than
 * being marched down a linear scene chain, the player picks which lead to pursue from a set
 * of leads — each of which hands off to an ordinary scene elsewhere in the case.
 *
 * `leads` are gated by flags and by how many sessions the player has left, so the board is a
 * real choice about what NOT to look at. A lead marked `required` must be taken before the
 * board will release the player to `next`.
 */
export interface BoardLead {
  id: string;
  label: string;
  /** The pin's one-line hook, shown under the label. */
  note: string;
  /** The scene this lead opens. Must exist in the case. */
  sceneId: string;
  /** Only offered once this flag is set. Omit for always-available. */
  requiresFlag?: string;
  /** The board will not release the player until every required lead is spent. */
  required?: boolean;
  /** Evidence ids to draw string between when this lead is done — the board's payoff. */
  connects?: string[];
}

export interface CaseBoardScene extends SceneBase {
  type: "case_board";
  prompt: string;
  leads: BoardLead[];
  /**
   * Budget for the *optional* (non-`required`) leads the player may pursue — §3.2 triage.
   * Required leads are always available and do not draw from this budget, so the board can
   * never soft-lock, but the optional threads the player does not chase are genuinely gone.
   * Total leads seen = (required leads) + `sessions`.
   */
  sessions: number;
}

export interface CourtroomScene extends SceneBase {
  type: "courtroom";
  /** Banner above the transcript, e.g. "Direct Examination". */
  phase?: string;
  lines: DialogueLine[];
  onEnter?: Effect[];
}

export interface EvidenceReviewScene extends SceneBase {
  type: "evidence_review";
  prompt: string;
  evidenceIds: string[];
  stations?: InvestigationStation[];
  questions?: string[];
  localDeduction?: string;
  /** Every item must be opened before the scene will let the player leave. */
  requireAll?: boolean;
}

export interface InvestigationStation {
  id: string;
  label: string;
  detail: string;
  evidenceIds?: string[];
}

export interface CrossExaminationScene extends SceneBase {
  type: "cross_examination";
  testimonyId: string;
  allowBiasFlag: boolean;
  // Credibility is rated in the dedicated `witness_assessment` scene, never inline here — the
  // old `allowCredibilityRating` flag was `false` on every scene and read nowhere, so it was
  // removed (§3.1 dead-code purge).
}

export interface ChoiceOption {
  id: string;
  label: string;
  /** Feedback shown after the player commits, before the scene advances. */
  detail?: string;
  effects?: Effect[];
}

/** Bias poll, jury-room focus, evidence interpretation, deliberation positions. */
export interface ChoiceScene extends SceneBase {
  type: "choice";
  prompt: string;
  /** Juror chatter shown above the prompt. */
  lines?: DialogueLine[];
  options: ChoiceOption[];
  /** Set only when the question has a legally correct answer worth teaching. */
  correctOptionId?: string;
  explanation?: string;
}

export interface JuryQuestionOption {
  id: string;
  /** The question as the player submits it to the judge. */
  question: string;
  exchange: DialogueLine[];
  effects?: Effect[];
}

export interface JuryQuestionScene extends SceneBase {
  type: "jury_question";
  witnessId: string;
  /** How many the judge will allow. The rest stay unasked — that is the cost. */
  allowed: number;
  options: JuryQuestionOption[];
}

export interface WitnessAssessmentScene extends SceneBase {
  type: "witness_assessment";
  witnessId: string;
}

/** The guilt / doubt ledger the player sorts after Detective Cole. */
export interface BalanceScene extends SceneBase {
  type: "balance";
  prompt: string;
  rows: { id: string; guilt: string; doubt: string }[];
}

export interface VoteScene extends SceneBase {
  type: "vote";
  prompt: string;
  suspectId: string;
  allowUndecided: boolean;
  /** The other jurors' scripted votes, revealed once the player commits. */
  jurorVotes: { jurorId: string; vote: "guilty" | "not_guilty" | "undecided" }[];
}

export interface DeliberationScene extends SceneBase {
  type: "deliberation";
  mode: "scripted" | "ai";
  scriptedLines?: string[];
  prompt?: string;
}

export interface VerdictScene extends SceneBase {
  type: "verdict";
  prompt: string;
  options: VerdictOption[];
}

export interface VerdictOption {
  id: string;
  label: string;
  suspectId: string;
  verdict: "guilty" | "not_guilty";
}

/** The answer key, finally shown. Reached only after the verdict is locked in. */
export interface RevealScene extends SceneBase {
  type: "reveal";
  paragraphs: string[];
  mistakes: string[];
}

export interface DashboardScene extends SceneBase {
  type: "dashboard";
}

/** The answer key. Never rendered before the reveal, never sent to the AI worker. */
export interface CaseTruth {
  correctVerdict: { suspectId: string; verdict: "guilty" | "not_guilty" }[];
  requiredContradictions: string[];
  reliableEvidenceIds: string[];
  misleadingEvidenceIds: string[];
  biasedWitnessIds: string[];
  /**
   * Optional structured-verdict rubric — §2.1. When present, scoring can evaluate the case as a
   * balance of named vectors (does surviving doubt-evidence outweigh guilt-evidence, is a
   * competing theory still standing) instead of a single scalar threshold. This is what lets a
   * *guilt-correct* case exist alongside an acquit-correct one without either being gameable by
   * chasing one bar. Absent on the scalar-only Brooks case; see docs/RESEARCH.md §2.1.
   */
  verdictRubric?: {
    /** Doubt is "reasonable" — acquit — when these vectors clear their thresholds. */
    acquitWhen?: { vector: string; atLeast: number }[];
    /** The state met its burden — convict-correct — when these do. */
    convictWhen?: { vector: string; atLeast: number }[];
  };
}
