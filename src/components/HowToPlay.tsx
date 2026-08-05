import { EvidenceTypeIcon, GavelIcon, TabIcon } from "./Icon";
import type { ReactNode } from "react";

/**
 * The briefing. Not a tutorial popup mid-trial — a calm, readable primer in the menu, using the
 * game's own icons so the player learns the vocabulary before they need it. Frames the actual
 * mechanic honestly: you are not solving the murder, you are testing whether the state proved it.
 */
const STEPS: { icon: ReactNode; head: string; body: string }[] = [
  {
    icon: <GavelIcon />,
    head: "You are a juror, not a detective",
    body:
      "No one in the room saw the crime. You weigh the same testimony and exhibits everyone else does, and decide only whether the prosecution met its burden — not who is guilty.",
  },
  {
    icon: <EvidenceTypeIcon type="witness_statement" />,
    head: "Catch contradictions",
    body:
      "During cross-examination, press a witness on a statement, then present the exhibit that contradicts it. The right exhibit cracks the account; the wrong one costs you standing.",
  },
  {
    icon: <TabIcon tab="evidence" />,
    head: "Read the witnesses",
    body:
      "Rate credibility on a five-step dial and flag bias where you see it. There is no red-to-green 'correct' meter — the reading is yours, and the debrief tells you afterward how it held up.",
  },
  {
    icon: <TabIcon tab="timeline" />,
    head: "Build reasonable doubt",
    body:
      "Every contradiction you find raises reasonable doubt. When the jury deliberates and votes, they are persuaded by the record you built — not by sincerity.",
  },
];

export function HowToPlay({ onBack }: { onBack: () => void }) {
  return (
    <main className="sheet-screen sheet-screen--caseboard fade-in">
      <section className="sheet sheet--wide">
        <header className="sheet-head">
          <div>
            <h2>How the trial works</h2>
            <p className="sheet-phase">The standard is proof beyond a reasonable doubt</p>
          </div>
        </header>

        <ol className="howto-steps">
          {STEPS.map((s) => (
            <li key={s.head} className="howto-step">
              <span className="howto-icon" aria-hidden="true">
                {s.icon}
              </span>
              <div>
                <h3>{s.head}</h3>
                <p>{s.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <p className="sheet-note">
          If a reasonable alternative explanation is still standing at the end, the state has not
          carried its burden — even if you privately believe the defendant probably did it.
        </p>

        <div className="actions">
          <button type="button" className="btn btn--primary" onClick={onBack}>
            Back to the menu
          </button>
        </div>
      </section>
    </main>
  );
}
