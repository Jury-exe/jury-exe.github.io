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
    unlockedTimeline: [],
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
    choices: {},
    questionsAsked: [],
    leadsTaken: [],
    missedStatements: [],
    sceneRecords: [],
    readSceneRecords: [],
    caseVectors: {},
    standing: 100,
    documentMarks: {},
    highlightedFields: [],
    comparisonRecords: [],
    playerTimeline: [],
    reasoningCards: [],
    caseTheories: (caseFile.theorySeeds ?? []).map((theory) => ({
      id: theory.id,
      title: theory.title,
      summary: theory.summary,
      supportingEvidenceIds: [],
      contradictingEvidenceIds: [],
      assumptions: [],
      unansweredQuestions: [],
    })),
    activeTheoryId: caseFile.theorySeeds?.[0]?.id,
    beliefHistory: [],
  };
}

const clamp = (n: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n));

/**
 * The room's patience for a wrong objection — §3.2. A misplaced accusation always costs
 * standing, even when the author wrote no `onWrongPresent`, so guessing is never free. A case
 * can stack a larger, bespoke penalty (locked line, doubt decay) on top via `onWrongPresent`.
 */
const WRONG_PRESENT_STANDING_PENALTY = 8;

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

    case "APPLY_EFFECTS":
      return applyEffects(state, action.effects);

    // The core loop: right evidence on the right statement is the whole game.
    case "PRESENT_EVIDENCE": {
      const stmt = currentStatement(state, caseFile, action.testimonyId);
      if (!stmt) return state;

      if (stmt.contradictedByEvidenceIds.includes(action.evidenceId)) {
        // A line can only be broken once. Without this, presenting the same document
        // twice would pay out its confidence effects twice.
        if (state.contradictionsFound.includes(stmt.id)) return state;

        const next = applyEffects(state, stmt.onContradiction);
        return { ...next, contradictionsFound: [...next.contradictionsFound, stmt.id] };
      }

      const penalised = applyEffects(state, stmt.onWrongPresent ?? []);
      return {
        ...penalised,
        standing: clamp(penalised.standing - WRONG_PRESENT_STANDING_PENALTY),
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

    /**
     * The objection window closed on a line. Records the miss and advances past it in one
     * step, because the clock running out IS the advance — there is no state in which a
     * player sits on an expired statement.
     *
     * A line already broken can't be missed, and a miss is only worth recording once (the
     * cursor can return to an earlier line when the player walks the record back).
     */
    case "MISS_STATEMENT": {
      const index = state.statementIndex[action.testimonyId] ?? 0;
      const last = statementCount(caseFile, action.testimonyId) - 1;
      const advanced = {
        ...state,
        statementIndex: {
          ...state.statementIndex,
          [action.testimonyId]: Math.min(index + 1, Math.max(last, 0)),
        },
      };

      if (
        state.contradictionsFound.includes(action.statementId) ||
        state.missedStatements.includes(action.statementId)
      ) {
        return advanced;
      }

      return { ...advanced, missedStatements: [...advanced.missedStatements, action.statementId] };
    }

    case "RECORD_SCENE":
      return state.sceneRecords.includes(action.sceneId)
        ? state
        : { ...state, sceneRecords: [...state.sceneRecords, action.sceneId] };

    case "READ_SCENE_RECORD": {
      if (state.readSceneRecords.includes(action.sceneId)) return state;

      const scene = getScene(caseFile, action.sceneId);
      const effects = scene?.type === "courtroom" || scene?.type === "cutscene" ? scene.onEnter : [];
      const next = applyEffects(state, effects);

      return {
        ...next,
        readSceneRecords: [...next.readSceneRecords, action.sceneId],
      };
    }

    case "MARK_DOCUMENT": {
      const existing = state.documentMarks[action.documentId] ?? { documentId: action.documentId };
      return {
        ...state,
        documentMarks: {
          ...state.documentMarks,
          [action.documentId]: {
            ...existing,
            reviewed: action.reviewed ?? existing.reviewed,
            pinned: action.pinned ?? existing.pinned,
            priority: action.priority ?? existing.priority,
          },
        },
      };
    }

    case "HIGHLIGHT_FIELD":
      return state.highlightedFields.some((field) => field.fieldId === action.fieldId)
        ? state
        : {
            ...state,
            highlightedFields: [
              ...state.highlightedFields,
              {
                fieldId: action.fieldId,
                note: action.note,
                sourceSceneId: action.sourceSceneId,
              },
            ],
          };

    case "RECORD_COMPARISON": {
      const nextTimeline = [...state.playerTimeline];
      const nextDiscovered = [...state.discoveredEvidence];
      const nextUnlocked = [...state.unlockedTimeline];

      for (const id of action.unlocks ?? []) {
        if (id.startsWith("ev_") && !nextDiscovered.includes(id)) nextDiscovered.push(id);
        if (id.startsWith("tl_") && !nextUnlocked.includes(id)) nextUnlocked.push(id);
        if (id.startsWith("ptl_") && !nextTimeline.some((event) => event.id === id)) {
          nextTimeline.push({
            id,
            title: "Corrected timeline point",
            startTime: 0,
            sourceIds: [action.record.leftFieldId, action.record.rightFieldId],
            certainty: "disputed",
            isPlayerPlaced: true,
          });
        }
      }

      return {
        ...state,
        discoveredEvidence: nextDiscovered,
        unlockedTimeline: nextUnlocked,
        playerTimeline: nextTimeline,
        comparisonRecords: [...state.comparisonRecords, action.record],
      };
    }

    case "ADD_PLAYER_TIMELINE_EVENT":
      return state.playerTimeline.some((event) => event.id === action.event.id)
        ? state
        : { ...state, playerTimeline: [...state.playerTimeline, action.event] };

    case "MOVE_PLAYER_TIMELINE_EVENT":
      return {
        ...state,
        playerTimeline: state.playerTimeline.map((event) =>
          event.id === action.eventId
            ? { ...event, startTime: action.startTime, endTime: action.endTime }
            : event,
        ),
      };

    case "ADD_REASONING_CARD":
      if (
        action.sourceId &&
        state.reasoningCards.some((card) => card.sourceId === action.sourceId && card.text === action.text)
      ) {
        return state;
      }
      return {
        ...state,
        reasoningCards: [
          ...state.reasoningCards,
          {
            id: `card_${state.reasoningCards.length + 1}`,
            text: action.text,
            category: action.category,
            sourceId: action.sourceId,
          },
        ],
      };

    case "MOVE_REASONING_CARD":
      return {
        ...state,
        reasoningCards: state.reasoningCards.map((card) =>
          card.id === action.cardId ? { ...card, category: action.category } : card,
        ),
      };

    case "ADD_THEORY_EVIDENCE":
      return {
        ...state,
        caseTheories: state.caseTheories.map((theory) => {
          if (theory.id !== action.theoryId) return theory;
          const key =
            action.relation === "supporting" ? "supportingEvidenceIds" : "contradictingEvidenceIds";
          return theory[key].includes(action.evidenceId)
            ? theory
            : { ...theory, [key]: [...theory[key], action.evidenceId] };
        }),
      };

    case "ADD_THEORY_ASSUMPTION":
      return {
        ...state,
        caseTheories: state.caseTheories.map((theory) =>
          theory.id === action.theoryId && !theory.assumptions.includes(action.text)
            ? { ...theory, assumptions: [...theory.assumptions, action.text] }
            : theory,
        ),
      };

    case "RECORD_BELIEF":
      return { ...state, beliefHistory: [...state.beliefHistory, action.snapshot] };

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

    // A position taken in the jury room. Recorded, not scored — the other jurors read
    // these back during deliberation, so a choice made early still costs something.
    case "CHOOSE_OPTION": {
      // You commit once. A second answer to the same question must not pay out again.
      if (state.choices[action.sceneId] !== undefined) return state;

      const next = applyEffects(state, action.effects ?? []);
      return {
        ...next,
        choices: { ...next.choices, [action.sceneId]: action.optionId },
      };
    }

    case "ASK_QUESTION": {
      if (state.questionsAsked.includes(action.optionId)) return state;
      const next = applyEffects(state, action.effects ?? []);
      return { ...next, questionsAsked: [...next.questionsAsked, action.optionId] };
    }

    /**
     * Spend a case-board lead and jump to the scene it opens.
     *
     * The route BACK to the board is not stored here — the lead's target scene chain ends
     * with a `next` the author points at the board, which keeps scene transitions in data
     * where every other transition in the game lives. This action only records the spend.
     */
    case "TAKE_LEAD": {
      if (state.leadsTaken.includes(action.leadId)) return state;
      return {
        ...state,
        leadsTaken: [...state.leadsTaken, action.leadId],
        currentSceneId: action.sceneId,
      };
    }

    case "CAST_BALLOT":
      return { ...state, initialVote: action.vote };

    case "SUBMIT_VERDICT":
      return {
        ...state,
        verdicts: { ...state.verdicts, [action.suspectId]: action.verdict },
      };

    case "RESET":
      return initialState(caseFile);
  }
}
