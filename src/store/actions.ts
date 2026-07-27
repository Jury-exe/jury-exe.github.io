import type { Effect } from "../types/case";
import type {
  BallotChoice,
  BeliefSnapshot,
  ChainCategory,
  ComparisonRecord,
  DocumentPriority,
  PlayerTimelineEvent,
  VerdictChoice,
} from "../types/state";

/** Everything a component may ask the engine to do. Components never mutate state. */
export type Action =
  | { type: "ADVANCE_SCENE"; sceneId?: string }
  | { type: "APPLY_EFFECTS"; effects: Effect[] }
  | { type: "PRESENT_EVIDENCE"; testimonyId: string; evidenceId: string }
  | { type: "PRESS_STATEMENT"; testimonyId: string }
  | { type: "NEXT_STATEMENT"; testimonyId: string }
  | { type: "PREV_STATEMENT"; testimonyId: string }
  | { type: "FLAG_BIAS"; statementId: string; flagged: boolean }
  | { type: "RATE_CREDIBILITY"; witnessId: string; rating: number }
  | { type: "DISCOVER_EVIDENCE"; evidenceId: string }
  | { type: "ADD_NOTE"; text: string }
  | { type: "CHOOSE_OPTION"; sceneId: string; optionId: string; effects?: Effect[] }
  | { type: "ASK_QUESTION"; optionId: string; effects?: Effect[] }
  | { type: "TAKE_LEAD"; leadId: string; sceneId: string }
  | { type: "MISS_STATEMENT"; testimonyId: string; statementId: string }
  | { type: "RECORD_SCENE"; sceneId: string }
  | { type: "READ_SCENE_RECORD"; sceneId: string }
  | { type: "MARK_DOCUMENT"; documentId: string; reviewed?: boolean; pinned?: boolean; priority?: DocumentPriority }
  | { type: "HIGHLIGHT_FIELD"; fieldId: string; note?: string; sourceSceneId?: string }
  | { type: "RECORD_COMPARISON"; record: ComparisonRecord; unlocks?: string[] }
  | { type: "ADD_PLAYER_TIMELINE_EVENT"; event: PlayerTimelineEvent }
  | { type: "MOVE_PLAYER_TIMELINE_EVENT"; eventId: string; startTime: number; endTime?: number }
  | { type: "ADD_REASONING_CARD"; text: string; category: ChainCategory; sourceId?: string }
  | { type: "MOVE_REASONING_CARD"; cardId: string; category: ChainCategory }
  | { type: "ADD_THEORY_EVIDENCE"; theoryId: string; evidenceId: string; relation: "supporting" | "contradicting" }
  | { type: "ADD_THEORY_ASSUMPTION"; theoryId: string; text: string }
  | { type: "RECORD_BELIEF"; snapshot: BeliefSnapshot }
  | { type: "CAST_BALLOT"; vote: BallotChoice }
  | { type: "SUBMIT_VERDICT"; suspectId: string; verdict: VerdictChoice }
  | { type: "RESET" };
