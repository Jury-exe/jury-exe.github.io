import type { Effect } from "../types/case";
import type { BallotChoice, VerdictChoice } from "../types/state";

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
  | { type: "CAST_BALLOT"; vote: BallotChoice }
  | { type: "SUBMIT_VERDICT"; suspectId: string; verdict: VerdictChoice }
  | { type: "RESET" };
