import { useEffect, useState } from "react";
import { currentStatement, getTestimony, statementCount } from "../../engine/sceneMachine";
import { useGame } from "../../store/GameContext";
import { discoveredEvidence, witnessById } from "../../store/selectors";
import type { CrossExaminationScene } from "../../types/case";
import { ExhibitArt } from "../art/ExhibitArt";
import { Portrait } from "../Portrait";

/**
 * THE CORE LOOP. Walk the transcript. Press a line for more, or hold a document against it
 * and see whether it holds. Every outcome comes from the reducer — this only dispatches.
 */
export function CrossExamination({ scene }: { scene: CrossExaminationScene }) {
  const { state, caseFile, dispatch } = useGame();
  const [pressed, setPressed] = useState(false);
  const [boardOpen, setBoardOpen] = useState(false);
  const [miss, setMiss] = useState<string | null>(null);

  const testimony = getTestimony(caseFile, scene.testimonyId);
  const stmt = currentStatement(state, caseFile, scene.testimonyId);
  const witness = testimony ? witnessById(caseFile, testimony.witnessId) : undefined;

  const index = state.statementIndex[scene.testimonyId] ?? 0;

  // A new line is a clean slate: last line's press response must not bleed into this one.
  useEffect(() => {
    setPressed(false);
    setMiss(null);
    setBoardOpen(false);
  }, [index, scene.testimonyId]);

  if (!testimony || !stmt) {
    return <p className="error">Missing testimony "{scene.testimonyId}".</p>;
  }

  const total = statementCount(caseFile, scene.testimonyId);
  const isLast = index >= total - 1;
  const board = discoveredEvidence(state, caseFile);
  const found = state.contradictionsFound.includes(stmt.id);
  const flagged = state.biasFlags[stmt.id] === true;

  const present = (evidenceId: string) => {
    const hit = stmt.contradictedByEvidenceIds.includes(evidenceId);
    setBoardOpen(false);
    setMiss(hit ? null : "That document does not touch this line. The room notices.");
    dispatch({ type: "PRESENT_EVIDENCE", testimonyId: scene.testimonyId, evidenceId });
  };

  return (
    <section className="scene scene--cross">
      <header className="scene-head">
        <h2>{scene.title}</h2>
        <p className="scene-phase">
          Sworn testimony · line {index + 1} of {total}
        </p>
      </header>

      <div className="witness-slab">
        <Portrait id={testimony.witnessId} />
        <div>
          <p className="witness-name">{witness?.name}</p>
          <p className="witness-role">{witness?.role}</p>
        </div>
      </div>

      <blockquote className={`statement ${found ? "statement--broken" : ""}`}>
        <p>"{stmt.text}"</p>
        {pressed && stmt.pressResponse && (
          <p className="press">
            <span className="press-tag">PRESSED</span>"{stmt.pressResponse}"
          </p>
        )}
      </blockquote>

      {found && <p className="verdict-line verdict-line--hit">Contradiction on the record.</p>}
      {miss && !found && <p className="verdict-line verdict-line--miss">{miss}</p>}

      <div className="actions">
        <button
          type="button"
          className="btn"
          onClick={() => {
            setPressed(true);
            dispatch({ type: "PRESS_STATEMENT", testimonyId: scene.testimonyId });
          }}
          disabled={!stmt.pressResponse || pressed}
        >
          Press
        </button>

        <button
          type="button"
          className="btn btn--primary"
          onClick={() => setBoardOpen((o) => !o)}
          disabled={board.length === 0 || found}
        >
          {found ? "Contradicted" : "Present evidence"}
        </button>

        {scene.allowBiasFlag && (
          <button
            type="button"
            className="btn btn--flag"
            aria-pressed={flagged}
            onClick={() =>
              dispatch({ type: "FLAG_BIAS", statementId: stmt.id, flagged: !flagged })
            }
          >
            {flagged ? "Bias flagged" : "Flag bias"}
          </button>
        )}
      </div>

      {boardOpen && (
        <div className="board">
          <p className="board-head">Which document contradicts this line?</p>
          <div className="exhibit-grid">
            {board.map((item) => (
              <button
                key={item.id}
                type="button"
                className="exhibit exhibit--illustrated"
                onClick={() => present(item.id)}
              >
                <span className="exhibit-thumb" aria-hidden="true">
                  <ExhibitArt item={item} />
                </span>
                <span className="exhibit-name">{item.name}</span>
                <span className="exhibit-summary">{item.summary}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <nav className="actions actions--sticky">
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => dispatch({ type: "PREV_STATEMENT", testimonyId: scene.testimonyId })}
          disabled={index === 0}
        >
          Back
        </button>

        {isLast ? (
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => dispatch({ type: "ADVANCE_SCENE" })}
          >
            Finish with this witness
          </button>
        ) : (
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => dispatch({ type: "NEXT_STATEMENT", testimonyId: scene.testimonyId })}
          >
            Next line
          </button>
        )}
        <span className="counter">
          {state.contradictionsFound.length} contradictions on the record
        </span>
      </nav>
    </section>
  );
}
