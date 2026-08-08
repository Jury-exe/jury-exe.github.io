import { useState } from "react";
import { beginSession } from "../../telemetry/telemetry";
import type { Covariates } from "../../telemetry/telemetry";

/**
 * Onboarding — Roadmap §4.3 (baseline covariates).
 *
 * Sits BEFORE the title screen: it gathers coarse demographic and attitude covariates and, via
 * `beginSession`, mints the session id everything else logs against.
 *
 * There is no consent gate here. The placeholder IRB form that used to open this flow was
 * removed; if this is ever fielded as a real study, the approved consent form goes back in
 * front of this screen rather than being reconstructed from the placeholder.
 *
 * The attitude items below are still PLACEHOLDERS — swap them for a licensed validated
 * instrument (e.g. the Revised Legal Attitudes Questionnaire) before fielding. See
 * docs/RESEARCH.md §4.3.
 */

type Step = "covariates" | "scales" | "done";

const AGE_BANDS = ["18–24", "25–34", "35–44", "45–54", "55–64", "65+", "Prefer not to say"];
const EDUCATION = [
  "High school or less",
  "Some college",
  "Bachelor's degree",
  "Graduate / professional",
  "Prefer not to say",
];

/**
 * PLACEHOLDER attitude items. Each is a statement rated 1 (strongly disagree) … 5 (strongly
 * agree). `reverse: true` items are reverse-scored at analysis time. These stand in for a
 * licensed scale; do not report psychometrics on these exact strings.
 */
const SCALE_ITEMS: { id: string; text: string; reverse?: boolean }[] = [
  { id: "atl_1", text: "If a person is arrested, they are probably guilty of something." },
  { id: "atl_2", text: "It is better to let some guilty people go free than to convict an innocent person.", reverse: true },
  { id: "atl_3", text: "The police rarely arrest the wrong person." },
  { id: "atl_4", text: "A defendant who does not testify is likely hiding something." },
  { id: "atl_5", text: "Circumstantial evidence alone should never be enough to convict.", reverse: true },
];

const LIKERT = [1, 2, 3, 4, 5];

export function Onboarding({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<Step>("covariates");

  const [ageBand, setAgeBand] = useState<string>("");
  const [education, setEducation] = useState<string>("");
  const [priorJuryService, setPriorJuryService] = useState<boolean | undefined>(undefined);
  const [legalTraining, setLegalTraining] = useState<boolean | undefined>(undefined);
  const [scaleResponses, setScaleResponses] = useState<Record<string, number>>({});

  const finish = () => {
    const covariates: Covariates = {
      ageBand: ageBand || undefined,
      education: education || undefined,
      priorJuryService,
      legalTraining,
      scaleResponses,
    };
    beginSession({ covariates });
    setStep("done");
    onDone();
  };

  return (
    <main className="sheet-screen sheet-screen--caseboard fade-in">
      <section className="sheet sheet--research scene--onboard">
        <header className="sheet-head">
          <div>
            <h2>Before you begin</h2>
            <p className="sheet-phase">Research session · Jury.exe</p>
          </div>
        </header>

        {step === "covariates" && (
          <div className="onboard-panel">
            <p className="prompt">A few questions about you</p>

            <fieldset className="onboard-field">
              <legend>Age</legend>
              <div className="onboard-opts">
                {AGE_BANDS.map((b) => (
                  <label key={b} className={`onboard-opt ${ageBand === b ? "onboard-opt--on" : ""}`}>
                    <input type="radio" name="age" checked={ageBand === b} onChange={() => setAgeBand(b)} />
                    {b}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="onboard-field">
              <legend>Highest education completed</legend>
              <div className="onboard-opts">
                {EDUCATION.map((e) => (
                  <label key={e} className={`onboard-opt ${education === e ? "onboard-opt--on" : ""}`}>
                    <input type="radio" name="edu" checked={education === e} onChange={() => setEducation(e)} />
                    {e}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="onboard-field">
              <legend>Have you ever served on a jury?</legend>
              <div className="onboard-opts">
                <label className={`onboard-opt ${priorJuryService === true ? "onboard-opt--on" : ""}`}>
                  <input type="radio" name="jury" checked={priorJuryService === true} onChange={() => setPriorJuryService(true)} />
                  Yes
                </label>
                <label className={`onboard-opt ${priorJuryService === false ? "onboard-opt--on" : ""}`}>
                  <input type="radio" name="jury" checked={priorJuryService === false} onChange={() => setPriorJuryService(false)} />
                  No
                </label>
              </div>
            </fieldset>

            <fieldset className="onboard-field">
              <legend>Do you have any formal legal training?</legend>
              <div className="onboard-opts">
                <label className={`onboard-opt ${legalTraining === true ? "onboard-opt--on" : ""}`}>
                  <input type="radio" name="legal" checked={legalTraining === true} onChange={() => setLegalTraining(true)} />
                  Yes
                </label>
                <label className={`onboard-opt ${legalTraining === false ? "onboard-opt--on" : ""}`}>
                  <input type="radio" name="legal" checked={legalTraining === false} onChange={() => setLegalTraining(false)} />
                  No
                </label>
              </div>
            </fieldset>

            <div className="actions actions--sticky">
              <button type="button" className="btn btn--primary" onClick={() => setStep("scales")}>
                Continue
              </button>
            </div>
          </div>
        )}

        {step === "scales" && (
          <div className="onboard-panel">
            <p className="prompt">How much do you agree with each statement?</p>
            <p className="onboard-hint">
              <em>[PLACEHOLDER items — swap for a licensed validated attitude scale.]</em> 1 =
              strongly disagree, 5 = strongly agree.
            </p>
            <ul className="onboard-scale">
              {SCALE_ITEMS.map((item) => (
                <li key={item.id} className="onboard-scale-row">
                  <p className="onboard-scale-text">{item.text}</p>
                  <div className="onboard-likert">
                    {LIKERT.map((v) => (
                      <label
                        key={v}
                        className={`onboard-likert-dot ${scaleResponses[item.id] === v ? "onboard-likert-dot--on" : ""}`}
                      >
                        <input
                          type="radio"
                          name={item.id}
                          checked={scaleResponses[item.id] === v}
                          onChange={() => setScaleResponses((r) => ({ ...r, [item.id]: v }))}
                        />
                        {v}
                      </label>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
            <div className="actions actions--sticky">
              <button type="button" className="btn btn--primary" onClick={finish}>
                Begin the study
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
