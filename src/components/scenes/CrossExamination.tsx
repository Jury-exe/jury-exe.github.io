import { useState } from "react";
import { currentStatement, getTestimony, statementCount } from "../../engine/sceneMachine";
import { useGame } from "../../store/GameContext";
import { discoveredEvidence, witnessById } from "../../store/selectors";
import type { CrossExaminationScene } from "../../types/case";

/**
 * THE CORE LOOP. Press a statement for more, or present evidence against it.
 * All outcomes come from the reducer — this component only dispatches.
 */
export function CrossExamination({ scene }: { scene: CrossExaminationScene }) {
  const { state, caseFile, dispatch } = useGame();
  const [pressed, setPressed] = useState(false);
  const [boardOpen, setBoardOpen] = useState(false);

  const testimony = getTestimony(caseFile, scene.testimonyId);
  const stmt = currentStatement(state, caseFile, scene.testimonyId);
  const witness = testimony ? witnessById(caseFile, testimony.witnessId) : undefined;

  if (!testimony || !stmt) return <p className="error">Missing testimony "{scene.testimonyId}".</p>;

  const index = state.statementIndex[scene.testimonyId] ?? 0;
  const total = statementCount(caseFile, scene.testimonyId);
  const isLast = index >= total - 1;

  const goNext = () => {
    setPressed(false);
    dispatch({ type: "NEXT_STATEMENT", testimonyId: scene.testimonyId });
  };

  const press = () => {
    setPressed(true);
    dispatch({ type: "PRESS_STATEMENT", testimonyId: scene.testimonyId });
  };

  const present = (evidenceId: string) => {
    setBoardOpen(false);
    dispatch({ type: "PRESENT_EVIDENCE", testimonyId: scene.testimonyId, evidenceId });
  };

  const board = discoveredEvidence(state, caseFile);
  const alreadyFound = state.contradictionsFound.includes(stmt.id);

  return (
    <section className="scene scene--cross">
      <h2>Cross-Examination{witness && `: ${witness.name}`}</h2>

      <p className="statement">"{stmt.text}"</p>
      {pressed && stmt.pressResponse && <p className="press-response">"{stmt.pressResponse}"</p>}
      {alreadyFound && <p className="hit">Contradiction found.</p>}

      <div className="actions">
        <button type="button" onClick={press} disabled={!stmt.pressResponse || pressed}>
          Press
        </button>
        <button type="button" onClick={() => setBoardOpen((o) => !o)} disabled={board.length === 0}>
          Present Evidence
        </button>
        {scene.allowBiasFlag && (
          <button
            type="button"
            onClick={() =>
              dispatch({
                type: "FLAG_BIAS",
                statementId: stmt.id,
                flagged: !state.biasFlags[stmt.id],
              })
            }
          >
            {state.biasFlags[stmt.id] ? "Un-flag bias" : "Flag bias"}
          </button>
        )}
      </div>

      {boardOpen && (
        <ul className="evidence-board">
          {board.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => present(item.id)}>
                {item.name}
              </button>
              <span className="summary">{item.summary}</span>
            </li>
          ))}
        </ul>
      )}

      {scene.allowCredibilityRating && witness && (
        <label className="credibility">
          Credibility of {witness.name}: {state.credibilityRatings[witness.id] ?? 50}
          <input
            type="range"
            min={0}
            max={100}
            value={state.credibilityRatings[witness.id] ?? 50}
            onChange={(e) =>
              dispatch({
                type: "RATE_CREDIBILITY",
                witnessId: witness.id,
                rating: Number(e.target.value),
              })
            }
          />
        </label>
      )}

      <nav className="statement-nav">
        <button
          type="button"
          onClick={() => dispatch({ type: "PREV_STATEMENT", testimonyId: scene.testimonyId })}
          disabled={index === 0}
        >
          Previous
        </button>
        <span>
          Statement {index + 1} / {total}
        </span>
        {isLast ? (
          <button type="button" onClick={() => dispatch({ type: "ADVANCE_SCENE" })}>
            End cross-examination
          </button>
        ) : (
          <button type="button" onClick={goNext}>
            Next
          </button>
        )}
      </nav>

      <aside className="meters">
        {caseFile.suspects.map((s) => (
          <p key={s.id}>
            {s.name} confidence: {state.confidence[s.id] ?? 50}
          </p>
        ))}
        <p>Wrong presents: {state.metrics.wrongPresents}</p>
      </aside>
    </section>
  );
}
