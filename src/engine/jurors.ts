import type { CaseFile, Juror } from "../types/case";
import type { GameState, VerdictChoice } from "../types/state";

/** The suspect on trial. The player votes on exactly one man; the case names him first. */
export function defendantId(caseFile: CaseFile): string {
  return caseFile.truth.correctVerdict[0]?.suspectId ?? caseFile.suspects[0]?.id ?? "";
}

/**
 * The single meter the whole game moves.
 *
 * Every contradiction, jury question and deliberation position emits `adjustConfidence`
 * against the defendant, so doubt is just its inverse. Keeping one number means an effect
 * can never be counted twice, and the HUD, the jurors and the final report all agree.
 */
export function doubtLevel(state: GameState, caseFile: CaseFile): number {
  return 100 - (state.confidence[defendantId(caseFile)] ?? 50);
}

/**
 * Structured-verdict evaluation — §2.1.
 *
 * When a case authors a `verdictRubric`, the "correct" verdict is a judgment over independent
 * case vectors (does surviving doubt-evidence clear its bar; is a competing theory still
 * standing) rather than a threshold on the single guilt scalar. A case with no rubric — like
 * Brooks today — returns `null` here and the scalar path stands, so this is purely additive.
 * This is the hook a *guilt-correct* case hangs its answer key on without either case being
 * gameable by chasing one bar.
 */
export function structuredVerdict(
  state: GameState,
  caseFile: CaseFile,
): "guilty" | "not_guilty" | null {
  const rubric = caseFile.truth.verdictRubric;
  if (!rubric) return null;

  const clears = (reqs?: { vector: string; atLeast: number }[]) =>
    !!reqs && reqs.length > 0 && reqs.every((r) => (state.caseVectors[r.vector] ?? 0) >= r.atLeast);

  // Reasonable doubt is decisive: if the acquit conditions hold, that governs even when the
  // state also built a strong guilt case — surviving doubt is the whole lesson.
  if (clears(rubric.acquitWhen)) return "not_guilty";
  if (clears(rubric.convictWhen)) return "guilty";
  return null;
}

export interface JurorVote {
  juror: Juror;
  vote: VerdictChoice;
  line: string;
}

export interface JuryOutcome {
  votes: JurorVote[];
  guilty: number;
  notGuilty: number;
  /** A real jury either agrees or hangs. Only unanimity delivers a verdict. */
  result: "guilty" | "not_guilty" | "hung";
  doubt: number;
}

/**
 * The other jurors' final votes, derived from the doubt the player actually built —
 * which contradictions they surfaced, which questions they spent, how they argued.
 * Each juror needs a different amount of it before they will acquit.
 */
export function juryOutcome(state: GameState, caseFile: CaseFile): JuryOutcome {
  const doubt = doubtLevel(state, caseFile);
  const playerVote = state.verdicts[defendantId(caseFile)];

  const votes: JurorVote[] = caseFile.jurors.map((juror) => {
    const acquits = doubt >= juror.acquitThreshold;
    return {
      juror,
      vote: acquits ? "not_guilty" : "guilty",
      line: acquits ? juror.acquitLine : juror.convictLine,
    };
  });

  const all = [...votes.map((v) => v.vote), ...(playerVote ? [playerVote] : [])];
  const guilty = all.filter((v) => v === "guilty").length;
  const notGuilty = all.filter((v) => v === "not_guilty").length;

  const result =
    notGuilty === 0 ? "guilty" : guilty === 0 ? "not_guilty" : "hung";

  return { votes, guilty, notGuilty, result, doubt };
}
