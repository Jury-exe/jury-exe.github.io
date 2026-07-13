import { createContext, useCallback, useContext, useMemo, useReducer } from "react";
import type { ReactNode } from "react";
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

  const [state, dispatch] = useReducer(reducer, caseFile, initialState);
  const value = useMemo(() => ({ state, caseFile, dispatch }), [state, caseFile]);

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used inside a <GameProvider>.");
  return ctx;
}
