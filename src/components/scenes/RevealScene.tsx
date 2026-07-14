import { useState } from "react";
import { useGame } from "../../store/GameContext";
import type { RevealScene as RevealSceneData } from "../../types/case";

/**
 * The answer key, and the only place in the game it is ever shown. It arrives AFTER the
 * verdict is locked, because a juror never gets to see it — and knowing that is the point.
 */
export function RevealScene({ scene }: { scene: RevealSceneData }) {
  const { dispatch } = useGame();
  const [shown, setShown] = useState(1);

  const done = shown >= scene.paragraphs.length;

  return (
    <section className="scene scene--reveal">
      <header className="scene-head">
        <h2>{scene.title}</h2>
        <p className="scene-phase">Case file · sealed</p>
      </header>

      <div className="reveal">
        {scene.paragraphs.slice(0, shown).map((p, i) => (
          <p key={i} className={i === 0 ? "reveal-lead" : ""}>
            {p}
          </p>
        ))}
      </div>

      {done && (
        <div className="readout">
          <h3>What he got wrong</h3>
          <ul className="mistakes">
            {scene.mistakes.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
          <p className="readout-teach">
            Every one of these was in reach of a juror who kept asking. None of them, alone or
            together, proves who swung the award — which is exactly why the state could not prove
            it was Evan Brooks.
          </p>
        </div>
      )}

      <div className="actions actions--sticky">
        {done ? (
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => dispatch({ type: "ADVANCE_SCENE" })}
          >
            See your juror report
          </button>
        ) : (
          <button type="button" className="btn btn--primary" onClick={() => setShown((n) => n + 1)}>
            Read on
          </button>
        )}
      </div>
    </section>
  );
}
