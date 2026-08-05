import { useState } from "react";
import { logEvent } from "../telemetry/telemetry";
import type { CaseFile } from "../types/case";

/**
 * Content-matched static control — Roadmap §2.2.
 *
 * The causal claim "interactivity teaches" needs a condition that holds *content* constant and
 * removes *interactivity*. This renders the same case — synopsis, timeline, exhibits, the
 * witnesses, and the same reasonable-doubt instruction the judge gives in the game — as a plain
 * reading, then collects the same verdict + a free-text rationale, with no objection clock, no
 * evidence-presentation puzzle, no meter. Everything is logged through the same telemetry sink
 * so the two arms are analysed identically.
 *
 * The facts are composed from the CaseFile itself so the control never drifts from the game's
 * content: change the case and the control follows.
 */

/** The pattern instruction, matched to the judge's charge in the game's closing. */
const REASONABLE_DOUBT_INSTRUCTION = [
  "The defendant is presumed innocent unless the prosecution proves each element of the offense beyond a reasonable doubt.",
  "A reasonable doubt is not an imaginary or purely speculative doubt. It is a doubt based on reason and evidence — or on the lack of evidence.",
  "You do not need to agree on the identity of another possible perpetrator. You may believe the defendant is suspicious and still find that the prosecution has not carried its burden.",
];

export function StaticControl({ caseFile, onDone }: { caseFile: CaseFile; onDone: () => void }) {
  const [verdict, setVerdict] = useState<"guilty" | "not_guilty" | "">("");
  const [rationale, setRationale] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const submit = () => {
    logEvent("control.verdict", { verdict }, "static_control");
    // The rationale is coded qualitatively (§4.4). It contains no PII by instruction.
    logEvent("control.rationale", { text: rationale.trim(), length: rationale.trim().length }, "static_control");
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <main className="sheet-screen sheet-screen--caseboard fade-in">
        <section className="sheet sheet--research scene--control">
          <header className="sheet-head">
            <div>
              <h2>Recorded</h2>
              <p className="sheet-phase">Control condition · {caseFile.title}</p>
            </div>
          </header>
          <p className="prompt">Thank you. Your verdict and reasoning have been recorded.</p>
          <div className="actions actions--sticky">
            <button type="button" className="btn btn--primary" onClick={onDone}>
              Continue
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="sheet-screen sheet-screen--caseboard fade-in">
      <section className="sheet sheet--research scene--control">
        <header className="sheet-head">
          <div>
            <h2>{caseFile.title}</h2>
            <p className="sheet-phase">Case file · {caseFile.charge}</p>
          </div>
        </header>

        <p className="prompt">The case</p>
        <p className="control-para">{caseFile.synopsis}</p>

        <h3 className="control-head">Timeline</h3>
        <ul className="control-list">
          {caseFile.timeline.map((t) => (
            <li key={t.id}>
              <strong>{t.time}</strong> — {t.text}
            </li>
          ))}
        </ul>

        <h3 className="control-head">Witnesses</h3>
        <ul className="control-list">
          {caseFile.witnesses.map((w) => (
            <li key={w.id}>
              <strong>{w.name}</strong> ({w.role}). {w.bio}
            </li>
          ))}
        </ul>

        <h3 className="control-head">Exhibits</h3>
        <ul className="control-list">
          {caseFile.evidence.map((e) => (
            <li key={e.id}>
              <strong>{e.name}</strong> — {e.summary}
            </li>
          ))}
        </ul>

        <h3 className="control-head">The judge's instruction</h3>
        <div className="control-instruction">
          {REASONABLE_DOUBT_INSTRUCTION.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>

        <h3 className="control-head">Your verdict</h3>
        <div className="onboard-opts">
          <label className={`onboard-opt ${verdict === "not_guilty" ? "onboard-opt--on" : ""}`}>
            <input type="radio" name="verdict" checked={verdict === "not_guilty"} onChange={() => setVerdict("not_guilty")} />
            Not guilty
          </label>
          <label className={`onboard-opt ${verdict === "guilty" ? "onboard-opt--on" : ""}`}>
            <input type="radio" name="verdict" checked={verdict === "guilty"} onChange={() => setVerdict("guilty")} />
            Guilty
          </label>
        </div>

        <h3 className="control-head">Your reasoning</h3>
        <textarea
          className="control-rationale"
          rows={5}
          placeholder="In a sentence or two, explain the reasoning behind your verdict."
          value={rationale}
          onChange={(e) => setRationale(e.target.value)}
        />

        <div className="actions actions--sticky">
          <button
            type="button"
            className="btn btn--primary"
            disabled={!verdict || rationale.trim().length === 0}
            onClick={submit}
          >
            Submit verdict
          </button>
        </div>
      </section>
    </main>
  );
}
