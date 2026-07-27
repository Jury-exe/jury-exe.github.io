import type { CaseFile } from "../types/case";
import type { FinalReport, GameState } from "../types/state";
import { defendantId, doubtLevel, structuredVerdict } from "./jurors";

/** Fraction of `items` satisfying `pred`. An empty set scores 1 — nothing to get wrong. */
function ratio<T>(items: T[], pred: (item: T) => boolean): number {
  if (items.length === 0) return 1;
  return items.filter(pred).length / items.length;
}

/**
 * Compares the player's run against the case's answer key. Derived, never stored.
 * The truth key is read ONLY here and in the dashboard — never sent to the AI worker.
 */
export function buildFinalReport(state: GameState, caseFile: CaseFile): FinalReport {
  const { truth } = caseFile;

  // A case with a structured rubric (§2.1) is graded on the vectors the player actually built,
  // not on a fixed answer key — so a *guilt-correct* case scores a reasoned conviction correct.
  // Cases without a rubric keep the authored `correctVerdict` comparison unchanged.
  const structured = structuredVerdict(state, caseFile);
  const verdictCorrect =
    structured !== null
      ? state.verdicts[defendantId(caseFile)] === structured
      : truth.correctVerdict.length > 0 &&
        truth.correctVerdict.every(
          ({ suspectId, verdict }) => state.verdicts[suspectId] === verdict,
        );

  const found = truth.requiredContradictions.filter((id) => state.contradictionsFound.includes(id));

  // Which witnesses did the player flag? biasFlags are keyed by statementId, so map
  // each flagged statement back to the witness who said it.
  const flaggedWitnessIds = new Set(
    caseFile.testimonies
      .filter((t) => t.statements.some((s) => state.biasFlags[s.id]))
      .map((t) => t.witnessId),
  );

  // Right on the biased witnesses AND not crying bias on the honest ones.
  const biasAccuracy = ratio(caseFile.witnesses, (w) =>
    truth.biasedWitnessIds.includes(w.id)
      ? flaggedWitnessIds.has(w.id)
      : !flaggedWitnessIds.has(w.id),
  );

  // A rating counts as accurate if it lands within 20 points of the authored baseline.
  const rated = caseFile.witnesses.filter((w) => state.credibilityRatings[w.id] !== undefined);
  const credibilityAccuracy = ratio(
    rated,
    (w) => Math.abs(state.credibilityRatings[w.id] - w.baselineCredibility) <= 20,
  );

  // Exhibits unlock as they are shown in court, so holding one is not trusting it.
  // A misleading exhibit counts against the player only if no contradiction they found
  // defuses it — the prosecution's broken watch still keeping its authority.
  const debunked = new Set(
    caseFile.testimonies
      .flatMap((t) => t.statements)
      .filter((s) => state.contradictionsFound.includes(s.id))
      .flatMap((s) => s.debunks ?? []),
  );
  const trustedMisleadingEvidence = truth.misleadingEvidenceIds.filter(
    (id) => state.discoveredEvidence.includes(id) && !debunked.has(id),
  );
  const missedEvidence = truth.reliableEvidenceIds.filter(
    (id) => !state.discoveredEvidence.includes(id),
  );

  const report: Omit<FinalReport, "summary"> = {
    verdictCorrect,
    contradictionsFound: found.length,
    contradictionsTotal: truth.requiredContradictions.length,
    biasAccuracy,
    credibilityAccuracy,
    trustedMisleadingEvidence,
    missedEvidence,
    wrongPresents: state.metrics.wrongPresents,
    questionsAsked: state.questionsAsked.length,
    doubt: doubtLevel(state, caseFile),
  };

  return { ...report, summary: summarise(report) };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function summarise(r: Omit<FinalReport, "summary">): string {
  const verdict = r.verdictCorrect
    ? "You reached the verdict the evidence supports."
    : "Your verdict is not the one the evidence supports.";

  // Built as clauses so the sentence reads correctly whichever ones apply.
  let found = `You found ${r.contradictionsFound} of ${plural(r.contradictionsTotal, "contradiction", "contradictions")}`;
  if (r.wrongPresents > 0) {
    found += `, but presented the wrong evidence ${plural(r.wrongPresents, "time", "times")}`;
  }
  found += ".";

  const sentences = [verdict, found];

  const lapses: string[] = [];
  if (r.trustedMisleadingEvidence.length > 0) {
    lapses.push(
      `trusted ${plural(r.trustedMisleadingEvidence.length, "misleading item", "misleading items")}`,
    );
  }
  if (r.missedEvidence.length > 0) {
    lapses.push(
      `never surfaced ${plural(r.missedEvidence.length, "reliable item", "reliable items")}`,
    );
  }
  if (lapses.length > 0) sentences.push(`You ${lapses.join(" and ")}.`);

  return sentences.join(" ");
}
