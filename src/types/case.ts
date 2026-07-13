// Authored content types. See docs/DATA_MODEL.md §1 — this file IS the contract.
// Changing a type here changes what the writer may author. Do it deliberately.

export interface CaseFile {
  id: string;
  title: string;
  synopsis: string;
  suspects: Suspect[];
  witnesses: Witness[];
  evidence: EvidenceItem[];
  testimonies: Testimony[];
  scenes: Scene[];
  startSceneId: string;
  truth: CaseTruth;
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
}

/** The only verbs that change state. Content emits these; the reducer applies them. */
export type Effect =
  | { kind: "adjustConfidence"; target: string; delta: number }
  | { kind: "unlockEvidence"; evidenceId: string }
  | { kind: "revealStatement"; statementId: string }
  | { kind: "addNote"; text: string }
  | { kind: "setFlag"; flag: string; value: boolean }
  | { kind: "goToScene"; sceneId: string };

export type Scene =
  | CourtroomScene
  | EvidenceReviewScene
  | CrossExaminationScene
  | DeliberationScene
  | VerdictScene
  | DashboardScene;

export type SceneType = Scene["type"];

interface SceneBase {
  id: string;
  next?: string;
}

export interface CourtroomScene extends SceneBase {
  type: "courtroom";
  speakerId?: string;
  lines: string[];
}

export interface EvidenceReviewScene extends SceneBase {
  type: "evidence_review";
  prompt: string;
  evidenceIds: string[];
}

export interface CrossExaminationScene extends SceneBase {
  type: "cross_examination";
  testimonyId: string;
  allowBiasFlag: boolean;
  allowCredibilityRating: boolean;
}

export interface DeliberationScene extends SceneBase {
  type: "deliberation";
  mode: "scripted" | "ai";
  scriptedLines?: string[];
  prompt?: string;
}

export interface VerdictScene extends SceneBase {
  type: "verdict";
  options: VerdictOption[];
}

export interface VerdictOption {
  id: string;
  label: string;
  suspectId: string;
  verdict: "guilty" | "not_guilty";
}

export interface DashboardScene extends SceneBase {
  type: "dashboard";
}

/** The answer key. Never rendered directly, never sent to the AI worker. */
export interface CaseTruth {
  correctVerdict: { suspectId: string; verdict: "guilty" | "not_guilty" }[];
  requiredContradictions: string[];
  reliableEvidenceIds: string[];
  misleadingEvidenceIds: string[];
  biasedWitnessIds: string[];
}
