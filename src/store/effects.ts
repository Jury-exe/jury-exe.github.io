import type { Effect } from "../types/case";
import type { GameState } from "../types/state";

const clamp = (n: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n));

/** Push a value onto a string[] only if absent. Keeps discovery idempotent. */
const withUnique = (list: string[], id: string): string[] =>
  list.includes(id) ? list : [...list, id];

/**
 * The single place an Effect becomes a state change. Pure: never mutates `state`.
 * Adding a new Effect kind in types/case.ts forces a new branch here — that's the point.
 */
export function applyEffect(state: GameState, effect: Effect): GameState {
  switch (effect.kind) {
    case "adjustConfidence": {
      const current = state.confidence[effect.target] ?? 50;
      return {
        ...state,
        confidence: {
          ...state.confidence,
          [effect.target]: clamp(current + effect.delta),
        },
      };
    }

    // §2.1 — independent case vectors. Deliberately NOT clamped to 0-100: a vector is a signed
    // accumulator of evidence weight, and the rubric compares totals rather than reading a bar.
    case "adjustVector": {
      const current = state.caseVectors[effect.vector] ?? 0;
      return {
        ...state,
        caseVectors: { ...state.caseVectors, [effect.vector]: current + effect.delta },
      };
    }

    // §3.2 — standing with the room. Clamped like confidence; the debrief reads it back.
    case "adjustStanding":
      return { ...state, standing: clamp(state.standing + effect.delta) };

    case "unlockEvidence":
      return {
        ...state,
        discoveredEvidence: withUnique(state.discoveredEvidence, effect.evidenceId),
      };

    case "unlockTimeline":
      return {
        ...state,
        unlockedTimeline: withUnique(state.unlockedTimeline, effect.entryId),
      };

    case "revealStatement":
      return {
        ...state,
        revealedStatements: withUnique(state.revealedStatements, effect.statementId),
      };

    case "addNote":
      return {
        ...state,
        notes: [
          ...state.notes,
          { id: `note_${state.notes.length + 1}`, text: effect.text, auto: true },
        ],
      };

    case "setFlag":
      return {
        ...state,
        flags: { ...state.flags, [effect.flag]: effect.value },
      };

    case "goToScene":
      return { ...state, currentSceneId: effect.sceneId };
  }
}

export function applyEffects(state: GameState, effects: Effect[] = []): GameState {
  return effects.reduce(applyEffect, state);
}
