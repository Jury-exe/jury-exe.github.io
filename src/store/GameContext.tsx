import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from "react";
import type { ReactNode } from "react";
import { logEvent, onSceneTransition, updateMeta } from "../telemetry/telemetry";
import type { CaseFile } from "../types/case";
import type { GameState } from "../types/state";
import type { Action } from "./actions";
import { gameReducer, initialState } from "./gameReducer";

interface GameContextValue {
  state: GameState;
  caseFile: CaseFile;
  dispatch: (action: Action) => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ caseFile, children }: { caseFile: CaseFile; children: ReactNode }) {
  // The reducer needs the case content to interpret actions, so bind it here.
  const reducer = useCallback(
    (state: GameState, action: Action) => gameReducer(state, action, caseFile),
    [caseFile],
  );

  const [state, rawDispatch] = useReducer(reducer, caseFile, initialState);

  // Telemetry middleware (§1.1). The reducer is the single mutation point, so wrapping dispatch
  // captures every decision with a timestamp and the scene it happened in. Actions carry only
  // content ids and player choices — no PII, and never the answer key.
  const sceneRef = useRef(state.currentSceneId);
  const dispatch = useCallback((action: Action) => {
    const { type, ...payload } = action;
    logEvent(type, payload, sceneRef.current);
    rawDispatch(action);
  }, []);

  // Attach the case id to the session once, and log scene transitions as their own batch
  // boundary (the natural point at which a network sink would flush).
  useEffect(() => updateMeta({ caseId: caseFile.id }), [caseFile.id]);
  useEffect(() => {
    if (state.currentSceneId !== sceneRef.current) {
      sceneRef.current = state.currentSceneId;
      onSceneTransition(state.currentSceneId);
    }
  }, [state.currentSceneId]);

  const value = useMemo(() => ({ state, caseFile, dispatch }), [state, caseFile, dispatch]);

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used inside a <GameProvider>.");
  return ctx;
}
