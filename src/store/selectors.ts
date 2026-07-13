import type { CaseFile, EvidenceItem, Suspect, Witness } from "../types/case";
import type { GameState } from "../types/state";

export function evidenceById(caseFile: CaseFile, id: string): EvidenceItem | undefined {
  return caseFile.evidence.find((e) => e.id === id);
}

export function witnessById(caseFile: CaseFile, id: string): Witness | undefined {
  return caseFile.witnesses.find((w) => w.id === id);
}

export function suspectById(caseFile: CaseFile, id: string): Suspect | undefined {
  return caseFile.suspects.find((s) => s.id === id);
}

/** The evidence the player has actually unlocked — what the evidence board renders. */
export function discoveredEvidence(state: GameState, caseFile: CaseFile): EvidenceItem[] {
  return state.discoveredEvidence
    .map((id) => evidenceById(caseFile, id))
    .filter((e): e is EvidenceItem => e !== undefined);
}

/**
 * The compact snapshot sent to the AI worker.
 *
 * SECURITY: this must never include caseFile.truth. It is the boundary that stops the
 * deliberation AI from being handed the answer key. Only what the player has observed.
 */
export function deliberationSnapshot(state: GameState, caseFile: CaseFile) {
  const statementText = (id: string) =>
    caseFile.testimonies.flatMap((t) => t.statements).find((s) => s.id === id)?.text ?? id;

  return {
    caseSynopsis: caseFile.synopsis,
    contradictionsFound: state.contradictionsFound.map(statementText),
    confidence: state.confidence,
    trustedEvidence: discoveredEvidence(state, caseFile).map((e) => e.name),
    flaggedWitnesses: Object.keys(state.biasFlags).filter((k) => state.biasFlags[k]),
    jurorCount: 4,
  };
}
