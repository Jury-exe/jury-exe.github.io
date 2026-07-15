import { useState } from "react";
import { useGame } from "../../store/GameContext";
import { evidenceById } from "../../store/selectors";
import type { EvidenceReviewScene as EvidenceReviewSceneData } from "../../types/case";
import { ExhibitArt } from "../art/ExhibitArt";

/**
 * Inspect exhibits and put them in your hands. Opening an item discovers it — an exhibit
 * you never opened is one you cannot present against a witness later.
 */
export function EvidenceReviewScene({ scene }: { scene: EvidenceReviewSceneData }) {
  const { state, caseFile, dispatch } = useGame();
  const [openId, setOpenId] = useState<string | null>(null);

  const open = (evidenceId: string) => {
    setOpenId(evidenceId);
    dispatch({ type: "DISCOVER_EVIDENCE", evidenceId });
  };

  const opened = openId ? evidenceById(caseFile, openId) : undefined;
  const unread = scene.evidenceIds.filter((id) => !state.discoveredEvidence.includes(id));
  const blocked = scene.requireAll === true && unread.length > 0;

  return (
    <section className="scene scene--evidence">
      <header className="scene-head">
        <h2>{scene.title}</h2>
        <p className="scene-phase">Exhibit Review</p>
      </header>

      <p className="prompt">{scene.prompt}</p>

      <div className="exhibit-grid">
        {scene.evidenceIds.map((id) => {
          const item = evidenceById(caseFile, id);
          if (!item) return null;
          const read = state.discoveredEvidence.includes(id);

          return (
            <button
              key={id}
              type="button"
              className={`exhibit exhibit--illustrated ${openId === id ? "exhibit--active" : ""} ${read ? "" : "exhibit--new"}`}
              onClick={() => open(id)}
            >
              <span className="exhibit-thumb" aria-hidden="true">
                <ExhibitArt item={item} />
              </span>
              <span className="exhibit-mark" aria-hidden="true">
                {read ? "✓" : "•"}
              </span>
              <span className="exhibit-name">{item.name}</span>
              <span className="exhibit-summary">{item.summary}</span>
            </button>
          );
        })}
      </div>

      {opened && (
        <article className="readout exhibit-open">
          <div className="exhibit-art" aria-hidden="true">
            <ExhibitArt item={opened} />
          </div>
          <div className="exhibit-open-body">
            <h3>{opened.name}</h3>
            <p>{opened.detail}</p>
            {opened.reliability !== undefined && (
              <p className="readout-meta">Reliability of source: {opened.reliability}%</p>
            )}
          </div>
        </article>
      )}

      <div className="actions actions--sticky">
        <button
          type="button"
          className="btn btn--primary"
          disabled={blocked}
          onClick={() => dispatch({ type: "ADVANCE_SCENE" })}
        >
          Return to the jury box
        </button>
        {blocked && (
          <span className="counter">
            {unread.length} exhibit{unread.length === 1 ? "" : "s"} still unopened
          </span>
        )}
      </div>
    </section>
  );
}
