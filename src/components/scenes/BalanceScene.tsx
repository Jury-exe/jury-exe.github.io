import { useGame } from "../../store/GameContext";
import type { BalanceScene as BalanceSceneData } from "../../types/case";

/**
 * The ledger: every fact of guilt, and what sits opposite it. Nothing to score here — the
 * point is that the player sees the two columns at the same width, in the same font.
 */
export function BalanceScene({ scene }: { scene: BalanceSceneData }) {
  const { dispatch } = useGame();

  return (
    <section className="scene scene--balance">
      <header className="scene-head">
        <h2>{scene.title}</h2>
        <p className="scene-phase">Your notebook</p>
      </header>

      <p className="prompt">{scene.prompt}</p>

      <div className="ledger">
        <p className="ledger-head ledger-head--guilt">Evidence of guilt</p>
        <p className="ledger-head ledger-head--doubt">Evidence of doubt</p>

        {scene.rows.map((row) => (
          <div key={row.id} className="ledger-row">
            <p className="ledger-cell ledger-cell--guilt">{row.guilt}</p>
            <p className="ledger-cell ledger-cell--doubt">{row.doubt}</p>
          </div>
        ))}
      </div>

      <div className="actions actions--sticky">
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => dispatch({ type: "ADVANCE_SCENE" })}
        >
          Close the notebook
        </button>
      </div>
    </section>
  );
}
