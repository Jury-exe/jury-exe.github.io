import { juryOutcome } from "../../engine/jurors";
import { buildFinalReport } from "../../engine/scoring";
import { useGame } from "../../store/GameContext";
import { evidenceById } from "../../store/selectors";
import { downloadSession, getSession } from "../../telemetry/telemetry";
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

  // The sequence the player chose on the case board, resolved back to lead labels. Read off
  // leadsTaken (which is ordered) rather than off the scene history, so it survives a replay.
  const leadLabels = new Map(
    caseFile.scenes
      .filter((s) => s.type === "case_board")
      .flatMap((s) => (s.type === "case_board" ? s.leads : []))
      .map((l) => [l.id, l.label.replace(/^Call /, "")]),
  );
  const witnessOrder = state.leadsTaken.map((id) => leadLabels.get(id) ?? id);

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
        <div className="stat">
          <p className="stat-value">{state.standing}</p>
          <p className="stat-label">Standing with the room</p>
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

        {/* The live-testimony clock only means something if running it out is named back to
            the player. A line that went by unchallenged is counted here whether or not the
            player ever knew there was something in it. */}
        <dt>Lines you let stand</dt>
        <dd>
          {state.missedStatements.length === 0
            ? "None — you spoke up on every line that needed it."
            : `${state.missedStatements.length} ${
                state.missedStatements.length === 1 ? "statement" : "statements"
              } went onto the record unchallenged while you were deciding.`}
        </dd>

        <dt>The order you called them</dt>
        <dd>
          {witnessOrder.length === 0
            ? "—"
            : `${witnessOrder.join(" → ")}. Everything you knew walking into each room, you chose.`}
        </dd>
      </dl>

      <div className="actions actions--sticky">
        <button type="button" className="btn btn--primary" onClick={() => dispatch({ type: "RESET" })}>
          Try the case again
        </button>
        <button type="button" className="btn" onClick={returnToMenu}>
          Return to the menu
        </button>
        {/* §1.1 — the coordinator's copy of this run's behavioural data. localStorage is the
            source of truth; this is the export. Shown only when a study session exists. */}
        {getSession() && (
          <button type="button" className="btn btn--ghost" onClick={downloadSession}>
            Export run data (JSON)
          </button>
        )}
      </div>
    </section>
  );
}
