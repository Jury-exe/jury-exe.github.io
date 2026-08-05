import { useState } from "react";
import { beginSession } from "../../telemetry/telemetry";
import type { Covariates } from "../../telemetry/telemetry";

/**
 * Onboarding — Roadmap §1.2 (consent / IRB / session assignment) + §4.3 (baseline covariates).
 *
 * Sits BEFORE the title screen. It records informed consent, gathers coarse demographic and
 * attitude covariates, and — via `beginSession` — mints a session id and assigns a
 * counterbalanced experimental condition. Nothing proceeds to the game until consent is given.
 *
 * The consent copy and the attitude items below are PLACEHOLDERS marked as such. Replace the
 * consent text with your IRB-approved form, and the attitude block with a licensed validated
 * instrument (e.g. the Revised Legal Attitudes Questionnaire) before fielding. See
 * docs/RESEARCH.md §4.3.
 */

type Step = "consent" | "covariates" | "scales" | "done";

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
  const [step, setStep] = useState<Step>("consent");
  const [consented, setConsented] = useState(false);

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
    beginSession({ consented: true, covariates });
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

        {step === "consent" && (
          <div className="onboard-panel">
            <p className="prompt">Informed consent</p>
            <div className="onboard-consent">
              <p>
                <em>[PLACEHOLDER — replace with your IRB-approved consent form.]</em>
              </p>
              <p>
                You are invited to take part in a research study on how people reason about
                evidence and the standard of proof. You will play through an interactive courtroom
                scenario and answer some questions. Participation is voluntary and you may stop at
                any time.
              </p>
              <p>
                The application records the choices you make and how long you take, tied only to a
                random session code — not to your name. This scenario depicts a criminal trial,
                including the possibility that an innocent person is convicted; if that framing is
                distressing you may withdraw at any point.
              </p>
            </div>
            <label className="onboard-check">
              <input
                type="checkbox"
                checked={consented}
                onChange={(e) => setConsented(e.target.checked)}
              />
              I have read the above and consent to take part.
            </label>
            <div className="actions actions--sticky">
              <button
                type="button"
                className="btn btn--primary"
                disabled={!consented}
                onClick={() => setStep("covariates")}
              >
                Continue
              </button>
            </div>
          </div>
        )}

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
