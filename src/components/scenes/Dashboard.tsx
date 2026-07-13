import { buildFinalReport } from "../../engine/scoring";
import { useGame } from "../../store/GameContext";
import { evidenceById } from "../../store/selectors";

const pct = (n: number) => `${Math.round(n * 100)}%`;

/** The final report: the player's run measured against the case's answer key. */
export function Dashboard() {
  const { state, caseFile, dispatch } = useGame();
  const report = buildFinalReport(state, caseFile);
  const name = (id: string) => evidenceById(caseFile, id)?.name ?? id;

  return (
    <section className="scene scene--dashboard">
      <h2>Juror Report</h2>
      <p className="summary">{report.summary}</p>

      <dl>
        <dt>Verdict</dt>
        <dd>{report.verdictCorrect ? "Supported by the evidence" : "Not supported"}</dd>

        <dt>Contradictions found</dt>
        <dd>
          {report.contradictionsFound} / {report.contradictionsTotal}
        </dd>

        <dt>Bias accuracy</dt>
        <dd>{pct(report.biasAccuracy)}</dd>

        <dt>Credibility accuracy</dt>
        <dd>{pct(report.credibilityAccuracy)}</dd>

        <dt>Wrong presents</dt>
        <dd>{report.wrongPresents}</dd>

        <dt>Misleading evidence you trusted</dt>
        <dd>
          {report.trustedMisleadingEvidence.length === 0
            ? "None"
            : report.trustedMisleadingEvidence.map(name).join(", ")}
        </dd>

        <dt>Reliable evidence you missed</dt>
        <dd>
          {report.missedEvidence.length === 0 ? "None" : report.missedEvidence.map(name).join(", ")}
        </dd>
      </dl>

      <button type="button" onClick={() => dispatch({ type: "RESET" })}>
        Try the case again
      </button>
    </section>
  );
}
