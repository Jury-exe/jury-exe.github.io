import { currentStatement, getScene, statementCount } from "../engine/sceneMachine";
import type { CaseFile } from "../types/case";
import type { GameState } from "../types/state";
import type { Action } from "./actions";
import { applyEffects } from "./effects";

export function initialState(caseFile: CaseFile): GameState {
  // Every suspect starts at a neutral 50 so `adjustConfidence` always has a baseline.
  const confidence: Record<string, number> = {};
  for (const suspect of caseFile.suspects) confidence[suspect.id] = 50;

  return {
    caseId: caseFile.id,
    currentSceneId: caseFile.startSceneId,
    discoveredEvidence: [],
    notes: [],
    credibilityRatings: {},
    contradictionsFound: [],
    biasFlags: {},
    confidence,
    flags: {},
    metrics: { wrongPresents: 0, pressesUsed: 0, hintsUsed: 0 },
    revealedStatements: [],
    verdicts: {},
    statementIndex: {},
  };
}

const clamp = (n: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n));

/**
 * The ONLY place GameState changes. Pure (state, action) => state, so it is
 * unit-testable without React. Reads case content to decide what an action means.
 */
export function gameReducer(state: GameState, action: Action, caseFile: CaseFile): GameState {
  switch (action.type) {
    case "ADVANCE_SCENE": {
      const target = action.sceneId ?? getScene(caseFile, state.currentSceneId)?.next;
      if (!target) return state; // terminal scene — nothing to advance to
      return { ...state, currentSceneId: target };
    }

    // The core loop: right evidence on the right statement is the whole game.
    case "PRESENT_EVIDENCE": {
      const stmt = currentStatement(state, caseFile, action.testimonyId);
      if (!stmt) return state;

      if (stmt.contradictedByEvidenceIds.includes(action.evidenceId)) {
        const next = applyEffects(state, stmt.onContradiction);
        return {
          ...next,
          contradictionsFound: next.contradictionsFound.includes(stmt.id)
            ? next.contradictionsFound
            : [...next.contradictionsFound, stmt.id],
        };
      }

      const penalised = applyEffects(state, stmt.onWrongPresent ?? []);
      return {
        ...penalised,
        metrics: { ...penalised.metrics, wrongPresents: penalised.metrics.wrongPresents + 1 },
      };
    }

    case "PRESS_STATEMENT": {
      const stmt = currentStatement(state, caseFile, action.testimonyId);
      if (!stmt?.pressResponse) return state;
      return {
        ...state,
        metrics: { ...state.metrics, pressesUsed: state.metrics.pressesUsed + 1 },
      };
    }

    case "NEXT_STATEMENT": {
      const index = state.statementIndex[action.testimonyId] ?? 0;
      const last = statementCount(caseFile, action.testimonyId) - 1;
      return {
        ...state,
        statementIndex: {
          ...state.statementIndex,
          [action.testimonyId]: Math.min(index + 1, Math.max(last, 0)),
        },
      };
    }

    case "PREV_STATEMENT": {
      const index = state.statementIndex[action.testimonyId] ?? 0;
      return {
        ...state,
        statementIndex: { ...state.statementIndex, [action.testimonyId]: Math.max(index - 1, 0) },
      };
    }

    case "FLAG_BIAS":
      return {
        ...state,
        biasFlags: { ...state.biasFlags, [action.statementId]: action.flagged },
      };

    case "RATE_CREDIBILITY":
      return {
        ...state,
        credibilityRatings: {
          ...state.credibilityRatings,
          [action.witnessId]: clamp(action.rating),
        },
      };

    case "DISCOVER_EVIDENCE":
      return state.discoveredEvidence.includes(action.evidenceId)
        ? state
        : { ...state, discoveredEvidence: [...state.discoveredEvidence, action.evidenceId] };

    case "ADD_NOTE":
      return {
        ...state,
        notes: [
          ...state.notes,
          { id: `note_${state.notes.length + 1}`, text: action.text, auto: false },
        ],
      };

    case "SUBMIT_VERDICT":
      return {
        ...state,
        verdicts: { ...state.verdicts, [action.suspectId]: action.verdict },
      };

    case "RESET":
      return initialState(caseFile);
  }
}
