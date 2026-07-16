import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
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

      {/* The witness is in the box and you are looking at them — not reading their file. */}
      <div className="stand stand--witness stand--fixed">
        <div className="stand-figure">
          <Portrait id={testimony.witnessId} size="stage" />
          <span className="stand-oath" aria-hidden="true">
            SWORN
          </span>
        </div>

        <div>
          <p className="say-plate">
            <span className="say-name">{witness?.name}</span>
            <span className="say-role">{witness?.role}</span>
          </p>

          <blockquote className={`statement ${found ? "statement--broken" : ""}`}>
            <p>"{stmt.text}"</p>
            {pressed && stmt.pressResponse && (
              <p className="press">
                <span className="press-tag">PRESSED</span>"{stmt.pressResponse}"
              </p>
            )}
          </blockquote>

          {/* Where you are in the sworn account, as ticks rather than a sentence — a juror
              should see at a glance which lines they have already worked. */}
          <ol className="ticks" aria-hidden="true">
            {Array.from({ length: total }, (_, i) => (
              <li
                key={i}
                className={`tick ${i === index ? "tick--here" : ""} ${
                  i < index ? "tick--past" : ""
                }`}
              />
            ))}
          </ol>
        </div>
      </div>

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

      {/* Presenting is the game's one accusatory act, so the documents come up over the
          courtroom and the player picks one to hold against the line — rather than hunting
          for it in a side panel while the witness waits.
          Portalled to the body: the stage clips its own descendants (it is an overflow-hidden
          scroll layer), and this has to cover the whole room — the notebook included. */}
      {boardOpen &&
        createPortal(
          <div
            className="board-scrim"
            role="dialog"
            aria-modal="true"
            aria-label="Choose a document to present"
            onClick={() => setBoardOpen(false)}
          >
          <div className="board" onClick={(e) => e.stopPropagation()}>
            <p className="board-head">Which document contradicts this line?</p>
            <blockquote className="board-quote">"{stmt.text}"</blockquote>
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
            <button type="button" className="btn btn--ghost" onClick={() => setBoardOpen(false)}>
              Withdraw
            </button>
            </div>
          </div>,
          document.body,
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
