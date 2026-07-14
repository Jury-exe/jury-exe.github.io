import type {
  CaseFile,
  Character,
  EvidenceItem,
  Suspect,
  TimelineEntry,
  Witness,
} from "../types/case";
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

/**
 * Anyone who can speak. Witnesses and suspects live in their own lists for the engine's
 * sake, but on the transcript they are just cast — so fall back to those before giving up.
 */
export function characterById(caseFile: CaseFile, id: string): Character | undefined {
  const cast = caseFile.cast.find((c) => c.id === id);
  if (cast) return cast;

  const witness = witnessById(caseFile, id);
  if (witness) {
    return { id, name: witness.name, role: witness.role, side: "witness" };
  }

  const suspect = suspectById(caseFile, id);
  if (suspect) return { id, name: suspect.name, role: "defendant", side: "defense" };

  const juror = caseFile.jurors.find((j) => j.id === id);
  if (juror) return { id, name: juror.name, role: `Juror ${juror.seat}`, side: "jury" };

  return undefined;
}

/** The evidence the player has actually unlocked — what the evidence board renders. */
export function discoveredEvidence(state: GameState, caseFile: CaseFile): EvidenceItem[] {
  return state.discoveredEvidence
    .map((id) => evidenceById(caseFile, id))
    .filter((e): e is EvidenceItem => e !== undefined);
}

/** The timeline tool: authored order, filtered to what the player has established. */
export function unlockedTimeline(state: GameState, caseFile: CaseFile): TimelineEntry[] {
  return caseFile.timeline.filter((entry) => state.unlockedTimeline.includes(entry.id));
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
    timeline: unlockedTimeline(state, caseFile).map((t) => `${t.time} — ${t.text}`),
    flaggedWitnesses: Object.keys(state.biasFlags).filter((k) => state.biasFlags[k]),
    jurors: caseFile.jurors.map((j) => ({ name: j.name, leaning: j.leaning })),
  };
}
