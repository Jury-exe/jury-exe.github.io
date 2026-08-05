import { VerdictSeal } from "./art/VerdictSeal";

/** Roles are the ones named in the GDD (docs/TIMELINE.md). System-level screen: same card and
 *  button vocabulary as the game, one value darker (§8.6). */
const CREDITS: { role: string; who: string }[] = [
  { role: "Case & Story", who: "Commonwealth v. Brooks — original narrative" },
  { role: "Design & Engineering", who: "Data-driven scene machine, engine & UI" },
  { role: "Art Direction", who: "Jury.exe Art Bible v1.0 — Production Baseline" },
  { role: "Illustration", who: "Flat-vector courtroom, seal & iconography" },
  { role: "Deliberation AI", who: "Cloudflare Worker + Gemini API (optional)" },
];

export function Credits({ onBack }: { onBack: () => void }) {
  return (
    <main className="sheet-screen sheet-screen--caseboard fade-in">
      <section className="sheet">
        <header className="sheet-head">
          <VerdictSeal className="sheet-crest" />
          <div>
            <h2>Credits</h2>
            <p className="sheet-phase">Jury.exe — a courtroom drama where you are the juror</p>
          </div>
        </header>

        <dl className="credit-list">
          {CREDITS.map((c) => (
            <div key={c.role} className="credit-row">
              <dt>{c.role}</dt>
              <dd>{c.who}</dd>
            </div>
          ))}
        </dl>

        <p className="sheet-note">
          Built to the Art Bible: editorial illustration on warm paper, color that carries
          personality but never guilt, and a verdict the trial is never allowed to resolve for you.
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
