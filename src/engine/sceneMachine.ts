import type { CaseFile, Scene, Statement, Testimony } from "../types/case";
import type { GameState } from "../types/state";

export function getScene(caseFile: CaseFile, sceneId: string): Scene | undefined {
  return caseFile.scenes.find((s) => s.id === sceneId);
}

export function currentScene(state: GameState, caseFile: CaseFile): Scene | undefined {
  return getScene(caseFile, state.currentSceneId);
}

/** The next scene id, or undefined when this scene is terminal. */
export function nextSceneId(state: GameState, caseFile: CaseFile): string | undefined {
  return currentScene(state, caseFile)?.next;
}

export function canAdvance(state: GameState, caseFile: CaseFile): boolean {
  return nextSceneId(state, caseFile) !== undefined;
}

export function getTestimony(caseFile: CaseFile, testimonyId: string): Testimony | undefined {
  return caseFile.testimonies.find((t) => t.id === testimonyId);
}

/** The statement the player is currently looking at in a cross-examination. */
export function currentStatement(
  state: GameState,
  caseFile: CaseFile,
  testimonyId: string,
): Statement | undefined {
  const testimony = getTestimony(caseFile, testimonyId);
  if (!testimony) return undefined;
  const index = state.statementIndex[testimonyId] ?? 0;
  return testimony.statements[index];
}

export function statementCount(caseFile: CaseFile, testimonyId: string): number {
  return getTestimony(caseFile, testimonyId)?.statements.length ?? 0;
}
