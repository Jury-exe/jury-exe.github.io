import { WndrDusk } from "./art/WndrDusk";

/**
 * The opening cutscene — a single held establishing shot with narrative titles that fade in over
 * it, then the entry button. Restrained motion only (§9.14): slow fades, no camera shake, no
 * bounce. It sets the epistemic frame the whole game depends on (§1.1) — you did not see the crime,
 * and neither did anyone else — before the player ever reaches a witness.
 *
 * It lives in app state (not the case scene machine), like the title and menu, and is skippable.
 */
const LINES = [
  "October 17. 11:52 PM.",
  "Maya Chen was still in Studio B, chasing a story about Richard Vale.",
  "By morning she was dead — and Evan Brooks was under arrest for her murder.",
  "You are Juror 6. You did not see what happened that night. Neither did anyone else.",
];

export function OpeningCutscene({ onEnter }: { onEnter: () => void }) {
  return (
    <main className="cutscene">
      <WndrDusk className="cutscene-art" />
      <div className="cutscene-scrim" aria-hidden="true" />

      <div className="cutscene-body">
        <p className="cutscene-kicker">Commonwealth v. Brooks</p>
        <div className="cutscene-lines">
          {LINES.map((line, i) => (
            <p key={i} className="cutscene-line" style={{ animationDelay: `${0.8 + i * 1.4}s` }}>
              {line}
            </p>
          ))}
        </div>

        <div className="cutscene-actions">
          <button type="button" className="btn btn--primary cutscene-enter" onClick={onEnter}>
            Enter the courtroom
          </button>
          <button type="button" className="btn btn--ghost cutscene-skip" onClick={onEnter}>
            Skip
          </button>
        </div>
      </div>
    </main>
  );
}
