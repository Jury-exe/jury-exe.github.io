import { juryOutcome } from "../../engine/jurors";
import { buildFinalReport } from "../../engine/scoring";
import { useGame } from "../../store/GameContext";
import { evidenceById } from "../../store/selectors";
import { useShellNav } from "../App";
import { VerdictSeal } from "../art/VerdictSeal";

const pct = (n: number) => `${Math.round(n * 100)}%`;

const VERDICT_WORD: Record<string, string> = {
  guilty: "Guilty",
  not_guilty: "Not Guilty",
  hung: "Mistrial",
};

/** The player's run, measured against the answer key. Derived, never stored. */
export function Dashboard() {
  const { state, caseFile, dispatch } = useGame();
  const { returnToMenu } = useShellNav();

  const report = buildFinalReport(state, caseFile);
  const outcome = juryOutcome(state, caseFile);
  const name = (id: string) => evidenceById(caseFile, id)?.name ?? id;
  const knewTheBurden = state.flags["knows_the_burden"] === true;

  return (
    <section className="scene scene--dashboard">
      <header className="debrief-crest">
        <VerdictSeal className="debrief-seal" />
        <p className="debrief-verdict-label">The jury returned</p>
        <p className="debrief-verdict">{VERDICT_WORD[outcome.result] ?? "—"}</p>
        <h2>Juror Report</h2>
        <p className="scene-phase">Juror 6 · Commonwealth v. Brooks</p>
      </header>

      <div className={`readout ${report.verdictCorrect ? "readout--right" : "readout--wrong"}`}>
        <h3>
          {report.verdictCorrect
            ? "You applied the standard."
            : "You did not apply the standard."}
        </h3>
        <p>{report.summary}</p>
        {!knewTheBurden && (
          <p className="readout-teach">
            The law: if a reasonable alternative explanation remains standing, the prosecution has
            not carried its burden — even if you privately believe the defendant probably did it.
          </p>
        )}
      </div>

      <div className="stats">
        <div className="stat">
          <p className="stat-value">
            {report.contradictionsFound}
            <span>/{report.contradictionsTotal}</span>
          </p>
          <p className="stat-label">Contradictions caught</p>
        </div>
        <div className="stat">
          <p className="stat-value">{report.doubt}</p>
          <p className="stat-label">Reasonable doubt built</p>
        </div>
        <div className="stat">
          <p className="stat-value">{report.questionsAsked}</p>
          <p className="stat-label">Questions to the bench</p>
        </div>
        <div className="stat">
          <p className="stat-value">{pct(report.biasAccuracy)}</p>
          <p className="stat-label">Bias read correctly</p>
        </div>
        <div className="stat">
          <p className="stat-value">{pct(report.credibilityAccuracy)}</p>
          <p className="stat-label">Credibility read correctly</p>
        </div>
        <div className="stat">
          <p className="stat-value">{report.wrongPresents}</p>
          <p className="stat-label">Wrong exhibits presented</p>
        </div>
      </div>

      <dl className="report">
        <dt>The jury's verdict</dt>
        <dd>
          {outcome.result === "hung"
            ? "Hung — mistrial"
            : outcome.result === "guilty"
              ? "Guilty"
              : "Not guilty"}
        </dd>

        <dt>Your first ballot</dt>
        <dd>
          {state.initialVote === "guilty"
            ? "Guilty"
            : state.initialVote === "not_guilty"
              ? "Not guilty"
              : "Undecided"}
        </dd>

        <dt>Misleading exhibits you never saw through</dt>
        <dd>
          {report.trustedMisleadingEvidence.length === 0
            ? "None — you tested every exhibit that was built to fool you."
            : report.trustedMisleadingEvidence.map(name).join(", ")}
        </dd>

        <dt>Reliable evidence you never opened</dt>
        <dd>
          {report.missedEvidence.length === 0
            ? "None."
            : report.missedEvidence.map(name).join(", ")}
        </dd>
      </dl>

      <div className="actions actions--sticky">
        <button type="button" className="btn btn--primary" onClick={() => dispatch({ type: "RESET" })}>
          Try the case again
        </button>
        <button type="button" className="btn" onClick={returnToMenu}>
          Return to the menu
        </button>
      </div>
    </section>
  );
}
