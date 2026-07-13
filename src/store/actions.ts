import type { VerdictChoice } from "../types/state";

/** Everything a component may ask the engine to do. Components never mutate state. */
export type Action =
  | { type: "ADVANCE_SCENE"; sceneId?: string }
  | { type: "PRESENT_EVIDENCE"; testimonyId: string; evidenceId: string }
  | { type: "PRESS_STATEMENT"; testimonyId: string }
  | { type: "NEXT_STATEMENT"; testimonyId: string }
  | { type: "PREV_STATEMENT"; testimonyId: string }
  | { type: "FLAG_BIAS"; statementId: string; flagged: boolean }
  | { type: "RATE_CREDIBILITY"; witnessId: string; rating: number }
  | { type: "DISCOVER_EVIDENCE"; evidenceId: string }
  | { type: "ADD_NOTE"; text: string }
  | { type: "SUBMIT_VERDICT"; suspectId: string; verdict: VerdictChoice }
  | { type: "RESET" };
