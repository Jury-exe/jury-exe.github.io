import { useState } from "react";
import { juryOutcome } from "../../engine/jurors";
import { useGame } from "../../store/GameContext";
import type { VerdictScene } from "../../types/case";
import { Portrait } from "../Portrait";

const RESULT: Record<string, { head: string; body: string }> = {
  guilty: {
    head: "Unanimous — Guilty",
    body: "The jury convicts Evan Brooks of second-degree murder.",
  },
  not_guilty: {
    head: "Unanimous — Not Guilty",
    body: "The jury acquits. Evan Brooks walks out of the courtroom a free man.",
  },
  hung: {
    head: "Hung Jury",
    body:
      "You cannot agree. The judge declares a mistrial. Evan Brooks will be tried again, by " +
      "twelve other people, on the same evidence — and Maya Chen's killer will read about it " +
      "in the morning.",
  },
};

/**
 * The player votes; the other jurors vote with the doubt the player actually built.
 * They are not persuaded by sincerity. They are persuaded by the record.
 */
export function VerdictScreen({ scene }: { scene: VerdictScene }) {
  const { state, caseFile, dispatch } = useGame();
  const [locked, setLocked] = useState(false);

  const suspectId = scene.options[0]?.suspectId ?? "";
  const chosen = state.verdicts[suspectId];
  const outcome = juryOutcome(state, caseFile);
  const result = RESULT[outcome.result];

  return (
    <section className="scene scene--verdict">
      <header className="scene-head">
        <h2>{scene.title}</h2>
        <p className="scene-phase">The verdict must be unanimous</p>
      </header>

      <p className="prompt prompt--large">{scene.prompt}</p>

      <ul className="options options--ballot">
        {scene.options.map((o) => (
          <li key={o.id}>
            <button
              type="button"
              className={`option option--${o.verdict} ${
                chosen === o.verdict ? "option--chosen" : chosen ? "option--dimmed" : ""
              }`}
              disabled={locked}
              onClick={() =>
                dispatch({ type: "SUBMIT_VERDICT", suspectId: o.suspectId, verdict: o.verdict })
              }
            >
              {o.label}
            </button>
          </li>
        ))}
      </ul>

      {!locked && chosen && (
        <div className="actions">
          <button type="button" className="btn btn--primary" onClick={() => setLocked(true)}>
            Deliver the verdict
          </button>
          <span className="counter">This cannot be taken back.</span>
        </div>
      )}

      {locked && (
        <>
          <ul className="ballots">
            {outcome.votes.map(({ juror, vote, line }) => (
              <li key={juror.id} className={`ballot ballot--${vote}`}>
                <Portrait id={juror.id} size="sm" />
                <div>
                  <p className="line-speaker">{juror.name}</p>
                  <p className="line-text">{line}</p>
                </div>
                <span className="ballot-vote">{vote === "guilty" ? "Guilty" : "Not guilty"}</span>
              </li>
            ))}
            <li className={`ballot ballot--player ballot--${chosen}`}>
              <Portrait size="sm" />
              <div>
                <p className="line-speaker">You</p>
                <p className="line-role">Juror 6</p>
              </div>
              <span className="ballot-vote">{chosen === "guilty" ? "Guilty" : "Not guilty"}</span>
            </li>
          </ul>

          <div className={`readout readout--${outcome.result}`}>
            <h3>{result.head}</h3>
            <p>{result.body}</p>
            <p className="readout-meta">
              {outcome.guilty} guilty · {outcome.notGuilty} not guilty · you built {outcome.doubt}%
              reasonable doubt in that room.
            </p>
          </div>

          <div className="actions actions--sticky">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => dispatch({ type: "ADVANCE_SCENE" })}
            >
              The court is adjourned
            </button>
          </div>
        </>
      )}
    </section>
  );
}
