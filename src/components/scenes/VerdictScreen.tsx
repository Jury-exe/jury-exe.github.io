import { useGame } from "../../store/GameContext";
import { suspectById } from "../../store/selectors";
import type { VerdictScene } from "../../types/case";

/** Record a verdict per suspect, then move to the scored dashboard. */
export function VerdictScreen({ scene }: { scene: VerdictScene }) {
  const { state, caseFile, dispatch } = useGame();

  // Every suspect named in the options must have a verdict before we can score.
  const suspectIds = [...new Set(scene.options.map((o) => o.suspectId))];
  const allDecided = suspectIds.every((id) => state.verdicts[id] !== undefined);

  return (
    <section className="scene scene--verdict">
      <h2>Your Verdict</h2>

      {suspectIds.map((suspectId) => {
        const suspect = suspectById(caseFile, suspectId);
        return (
          <fieldset key={suspectId}>
            <legend>{suspect?.name ?? suspectId}</legend>
            {scene.options
              .filter((o) => o.suspectId === suspectId)
              .map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={state.verdicts[suspectId] === option.verdict}
                  onClick={() =>
                    dispatch({ type: "SUBMIT_VERDICT", suspectId, verdict: option.verdict })
                  }
                >
                  {option.label}
                </button>
              ))}
          </fieldset>
        );
      })}

      <button
        type="button"
        disabled={!allDecided}
        onClick={() => dispatch({ type: "ADVANCE_SCENE" })}
      >
        Deliver verdict
      </button>
    </section>
  );
}
