import { useGame } from "../../store/GameContext";
import type { DeliberationScene } from "../../types/case";

/**
 * Scripted mode only, for now.
 *
 * Phase 3 adds mode === 'ai': build the snapshot with selectors.deliberationSnapshot()
 * (which deliberately excludes caseFile.truth), POST it to the Worker, and render the
 * juror lines. If that call fails, fall back to scriptedLines — a network blip must
 * never soft-lock a playthrough. See docs/AI_DELIBERATION.md.
 */
export function Deliberation({ scene }: { scene: DeliberationScene }) {
  const { dispatch } = useGame();
  const lines = scene.scriptedLines ?? [];

  return (
    <section className="scene scene--deliberation">
      <h2>Deliberation</h2>

      {scene.mode === "ai" && (
        <p className="notice">AI mode is not wired up yet — showing the scripted fallback.</p>
      )}

      <ul className="juror-lines">
        {lines.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>

      <button type="button" onClick={() => dispatch({ type: "ADVANCE_SCENE" })}>
        Proceed to verdict
      </button>
    </section>
  );
}
