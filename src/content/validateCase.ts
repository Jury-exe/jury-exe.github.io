import type { CaseFile, DialogueLine, Effect } from "../types/case";

/**
 * Dev-time integrity check for authored content. A dangling ID is otherwise a silent
 * no-op at runtime (present the right evidence, nothing happens) — the worst kind of
 * content bug to chase. Fail loudly at load instead.
 */
export function validateCase(caseFile: CaseFile): string[] {
  const errors: string[] = [];

  const sceneIds = new Set(caseFile.scenes.map((s) => s.id));
  const evidenceIds = new Set(caseFile.evidence.map((e) => e.id));
  const timelineIds = new Set(caseFile.timeline.map((t) => t.id));
  const witnessIds = new Set(caseFile.witnesses.map((w) => w.id));
  const suspectIds = new Set(caseFile.suspects.map((s) => s.id));
  const jurorIds = new Set(caseFile.jurors.map((j) => j.id));
  const testimonyIds = new Set(caseFile.testimonies.map((t) => t.id));
  const statementIds = new Set(caseFile.testimonies.flatMap((t) => t.statements.map((s) => s.id)));

  // Witnesses, suspects and jurors are cast members too — anyone may speak a line.
  const speakerIds = new Set([
    ...caseFile.cast.map((c) => c.id),
    ...witnessIds,
    ...suspectIds,
    ...jurorIds,
  ]);

  const dup = (label: string, ids: string[], unique: Set<string>) => {
    if (ids.length !== unique.size) errors.push(`Duplicate ${label} id(s).`);
  };
  dup("scene", caseFile.scenes.map((s) => s.id), sceneIds);
  dup("evidence", caseFile.evidence.map((e) => e.id), evidenceIds);
  dup("witness", caseFile.witnesses.map((w) => w.id), witnessIds);
  dup("timeline", caseFile.timeline.map((t) => t.id), timelineIds);
  dup("statement", caseFile.testimonies.flatMap((t) => t.statements.map((s) => s.id)), statementIds);

  if (!sceneIds.has(caseFile.startSceneId)) {
    errors.push(`startSceneId "${caseFile.startSceneId}" names no scene.`);
  }

  // Effects can jump anywhere, so check every effect target — not just scene.next.
  const checkEffects = (where: string, effects: Effect[] = []) => {
    for (const effect of effects) {
      switch (effect.kind) {
        case "goToScene":
          if (!sceneIds.has(effect.sceneId)) {
            errors.push(`${where}: goToScene "${effect.sceneId}" names no scene.`);
          }
          break;
        case "unlockEvidence":
          if (!evidenceIds.has(effect.evidenceId)) {
            errors.push(`${where}: unlockEvidence "${effect.evidenceId}" names no evidence.`);
          }
          break;
        case "unlockTimeline":
          if (!timelineIds.has(effect.entryId)) {
            errors.push(`${where}: unlockTimeline "${effect.entryId}" names no timeline entry.`);
          }
          break;
        case "revealStatement":
          if (!statementIds.has(effect.statementId)) {
            errors.push(`${where}: revealStatement "${effect.statementId}" names no statement.`);
          }
          break;
        case "adjustConfidence":
          if (!suspectIds.has(effect.target)) {
            errors.push(`${where}: adjustConfidence target "${effect.target}" matches no suspect.`);
          }
          break;
      }
    }
  };

  const checkLines = (where: string, lines: DialogueLine[] = []) => {
    for (const line of lines) {
      if (line.speakerId && !speakerIds.has(line.speakerId)) {
        errors.push(`${where}: speaker "${line.speakerId}" is in no cast list.`);
      }
    }
  };

  for (const scene of caseFile.scenes) {
    const where = `Scene "${scene.id}"`;
    if (scene.next && !sceneIds.has(scene.next)) {
      errors.push(`${where}: next "${scene.next}" names no scene.`);
    }

    switch (scene.type) {
      case "courtroom":
        checkLines(where, scene.lines);
        checkEffects(`${where} onEnter`, scene.onEnter);
        break;

      case "cutscene":
        checkEffects(`${where} onEnter`, scene.onEnter);
        if (scene.shots.length === 0) errors.push(`${where}: has no shots.`);
        for (const shot of scene.shots) {
          if (shot.speakerId && !speakerIds.has(shot.speakerId)) {
            errors.push(`${where} shot "${shot.id}": speaker "${shot.speakerId}" is in no cast list.`);
          }
        }
        break;

      /**
       * The board is the one scene that routes elsewhere by id, so its leads are exactly the
       * kind of dangling reference this validator exists to catch — a typo'd sceneId here
       * would strand the player on a blank stage with no way back into the trial.
       */
      case "case_board":
        if (scene.leads.length === 0) errors.push(`${where}: has no leads.`);
        if (scene.sessions < 1) errors.push(`${where}: sessions must be at least 1.`);
        for (const lead of scene.leads) {
          if (!sceneIds.has(lead.sceneId)) {
            errors.push(`${where} lead "${lead.id}": sceneId "${lead.sceneId}" names no scene.`);
          }
          for (const id of lead.connects ?? []) {
            if (!evidenceIds.has(id)) {
              errors.push(`${where} lead "${lead.id}": connects unknown evidence "${id}".`);
            }
          }
        }
        {
          // A board that cannot be satisfied is a soft-lock: the player would spend every
          // session and still be held by an unspent required lead.
          const required = scene.leads.filter((l) => l.required).length;
          if (required > scene.sessions) {
            errors.push(
              `${where}: ${required} required leads but only ${scene.sessions} sessions — unwinnable.`,
            );
          }
        }
        break;

      case "evidence_review":
        for (const id of scene.evidenceIds) {
          if (!evidenceIds.has(id)) errors.push(`${where}: unknown evidence "${id}".`);
        }
        break;

      case "cross_examination":
        if (!testimonyIds.has(scene.testimonyId)) {
          errors.push(`${where}: testimonyId "${scene.testimonyId}" names no testimony.`);
        }
        break;

      case "choice":
        checkLines(where, scene.lines);
        for (const option of scene.options) {
          checkEffects(`${where} option "${option.id}"`, option.effects);
        }
        if (scene.correctOptionId && !scene.options.some((o) => o.id === scene.correctOptionId)) {
          errors.push(`${where}: correctOptionId "${scene.correctOptionId}" names no option.`);
        }
        break;

      case "jury_question":
        if (!witnessIds.has(scene.witnessId) && !suspectIds.has(scene.witnessId)) {
          errors.push(`${where}: witnessId "${scene.witnessId}" names no witness or suspect.`);
        }
        if (scene.allowed < 1 || scene.allowed > scene.options.length) {
          errors.push(`${where}: allowed (${scene.allowed}) is outside the option count.`);
        }
        for (const option of scene.options) {
          checkLines(`${where} option "${option.id}"`, option.exchange);
          checkEffects(`${where} option "${option.id}"`, option.effects);
        }
        break;

      case "witness_assessment":
        if (!witnessIds.has(scene.witnessId)) {
          errors.push(`${where}: witnessId "${scene.witnessId}" names no witness.`);
        }
        break;

      case "vote":
        if (!suspectIds.has(scene.suspectId)) {
          errors.push(`${where}: suspectId "${scene.suspectId}" names no suspect.`);
        }
        for (const { jurorId } of scene.jurorVotes) {
          if (!jurorIds.has(jurorId)) errors.push(`${where}: unknown juror "${jurorId}".`);
        }
        break;

      case "verdict":
        for (const option of scene.options) {
          if (!suspectIds.has(option.suspectId)) {
            errors.push(`${where}: verdict option "${option.id}" names no suspect.`);
          }
        }
        break;
    }
  }

  for (const testimony of caseFile.testimonies) {
    if (!witnessIds.has(testimony.witnessId) && !suspectIds.has(testimony.witnessId)) {
      errors.push(`Testimony "${testimony.id}": witnessId "${testimony.witnessId}" is unknown.`);
    }
    for (const stmt of testimony.statements) {
      for (const id of [...stmt.contradictedByEvidenceIds, ...(stmt.debunks ?? [])]) {
        if (!evidenceIds.has(id)) {
          errors.push(`Statement "${stmt.id}": unknown evidence "${id}".`);
        }
      }
      checkEffects(`Statement "${stmt.id}" onContradiction`, stmt.onContradiction);
      checkEffects(`Statement "${stmt.id}" onWrongPresent`, stmt.onWrongPresent);
    }
  }

  const { truth } = caseFile;
  for (const id of truth.requiredContradictions) {
    if (!statementIds.has(id)) {
      errors.push(`truth.requiredContradictions: unknown statement "${id}".`);
    }
  }
  for (const id of [...truth.reliableEvidenceIds, ...truth.misleadingEvidenceIds]) {
    if (!evidenceIds.has(id)) errors.push(`truth: unknown evidence "${id}".`);
  }
  for (const id of truth.biasedWitnessIds) {
    if (!witnessIds.has(id)) errors.push(`truth.biasedWitnessIds: unknown witness "${id}".`);
  }
  for (const { suspectId } of truth.correctVerdict) {
    if (!suspectIds.has(suspectId)) {
      errors.push(`truth.correctVerdict: unknown suspect "${suspectId}".`);
    }
  }

  // A required contradiction with nothing to contradict it is a dead end, not a puzzle.
  const allStatements = caseFile.testimonies.flatMap((t) => t.statements);
  for (const id of truth.requiredContradictions) {
    const stmt = allStatements.find((s) => s.id === id);
    if (stmt && stmt.contradictedByEvidenceIds.length === 0) {
      errors.push(`truth.requiredContradictions: "${id}" has no contradicting evidence.`);
    }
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
