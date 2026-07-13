import type { CaseFile } from "../types/case";

/**
 * Dev-time integrity check for authored content. A dangling ID is otherwise a silent
 * no-op at runtime (present the right evidence, nothing happens) — the worst kind of
 * content bug to chase. Fail loudly at load instead.
 */
export function validateCase(caseFile: CaseFile): string[] {
  const errors: string[] = [];

  const sceneIds = new Set(caseFile.scenes.map((s) => s.id));
  const evidenceIds = new Set(caseFile.evidence.map((e) => e.id));
  const witnessIds = new Set(caseFile.witnesses.map((w) => w.id));
  const suspectIds = new Set(caseFile.suspects.map((s) => s.id));
  const testimonyIds = new Set(caseFile.testimonies.map((t) => t.id));
  const statementIds = new Set(caseFile.testimonies.flatMap((t) => t.statements.map((s) => s.id)));

  const dup = (label: string, ids: string[], unique: Set<string>) => {
    if (ids.length !== unique.size) errors.push(`Duplicate ${label} id(s).`);
  };
  dup("scene", caseFile.scenes.map((s) => s.id), sceneIds);
  dup("evidence", caseFile.evidence.map((e) => e.id), evidenceIds);
  dup("witness", caseFile.witnesses.map((w) => w.id), witnessIds);

  if (!sceneIds.has(caseFile.startSceneId)) {
    errors.push(`startSceneId "${caseFile.startSceneId}" names no scene.`);
  }

  // Effects can jump anywhere, so check every effect target too, not just scene.next.
  const checkEffects = (where: string, effects: { kind: string; [k: string]: unknown }[] = []) => {
    for (const effect of effects) {
      if (effect.kind === "goToScene" && !sceneIds.has(effect.sceneId as string)) {
        errors.push(`${where}: goToScene "${effect.sceneId}" names no scene.`);
      }
      if (effect.kind === "unlockEvidence" && !evidenceIds.has(effect.evidenceId as string)) {
        errors.push(`${where}: unlockEvidence "${effect.evidenceId}" names no evidence.`);
      }
      if (effect.kind === "revealStatement" && !statementIds.has(effect.statementId as string)) {
        errors.push(`${where}: revealStatement "${effect.statementId}" names no statement.`);
      }
      if (effect.kind === "adjustConfidence") {
        const target = effect.target as string;
        if (!suspectIds.has(target)) {
          // Theories are also valid targets, so this is a warning-shaped error: it only
          // fires for a target that matches no suspect at all.
          errors.push(
            `${where}: adjustConfidence target "${target}" matches no suspect (ok if it is a theory id).`,
          );
        }
      }
    }
  };

  for (const scene of caseFile.scenes) {
    if (scene.next && !sceneIds.has(scene.next)) {
      errors.push(`Scene "${scene.id}": next "${scene.next}" names no scene.`);
    }
    if (scene.type === "cross_examination" && !testimonyIds.has(scene.testimonyId)) {
      errors.push(`Scene "${scene.id}": testimonyId "${scene.testimonyId}" names no testimony.`);
    }
    if (scene.type === "evidence_review") {
      for (const id of scene.evidenceIds) {
        if (!evidenceIds.has(id)) {
          errors.push(`Scene "${scene.id}": evidenceIds contains unknown "${id}".`);
        }
      }
    }
    if (scene.type === "verdict") {
      for (const option of scene.options) {
        if (!suspectIds.has(option.suspectId)) {
          errors.push(`Scene "${scene.id}": verdict option "${option.id}" names no suspect.`);
        }
      }
    }
    if (scene.type === "courtroom" && scene.speakerId) {
      if (!witnessIds.has(scene.speakerId) && !suspectIds.has(scene.speakerId)) {
        errors.push(`Scene "${scene.id}": speakerId "${scene.speakerId}" is no witness or suspect.`);
      }
    }
  }

  for (const testimony of caseFile.testimonies) {
    if (!witnessIds.has(testimony.witnessId)) {
      errors.push(`Testimony "${testimony.id}": witnessId "${testimony.witnessId}" names no witness.`);
    }
    for (const stmt of testimony.statements) {
      for (const id of stmt.contradictedByEvidenceIds) {
        if (!evidenceIds.has(id)) {
          errors.push(
            `Statement "${stmt.id}": contradictedByEvidenceIds contains unknown evidence "${id}".`,
          );
        }
      }
      checkEffects(`Statement "${stmt.id}" onContradiction`, stmt.onContradiction);
      checkEffects(`Statement "${stmt.id}" onWrongPresent`, stmt.onWrongPresent);
    }
  }

  const { truth } = caseFile;
  for (const id of truth.requiredContradictions) {
    if (!statementIds.has(id)) errors.push(`truth.requiredContradictions: unknown statement "${id}".`);
  }
  for (const id of [...truth.reliableEvidenceIds, ...truth.misleadingEvidenceIds]) {
    if (!evidenceIds.has(id)) errors.push(`truth: unknown evidence "${id}".`);
  }
  for (const id of truth.biasedWitnessIds) {
    if (!witnessIds.has(id)) errors.push(`truth.biasedWitnessIds: unknown witness "${id}".`);
  }
  for (const { suspectId } of truth.correctVerdict) {
    if (!suspectIds.has(suspectId)) errors.push(`truth.correctVerdict: unknown suspect "${suspectId}".`);
  }

  return errors;
}

/** Call at startup in dev. Throws so a content typo cannot reach a playtester. */
export function assertValidCase(caseFile: CaseFile): void {
  const errors = validateCase(caseFile);
  if (errors.length > 0) {
    throw new Error(`Invalid case "${caseFile.id}":\n  - ${errors.join("\n  - ")}`);
  }
}
