import { useState } from "react";
import { useGame } from "../../store/GameContext";
import { evidenceById } from "../../store/selectors";
import type { EvidenceReviewScene as EvidenceReviewSceneData } from "../../types/case";

/** Inspect items and add them to the board. Opening an item discovers it. */
export function EvidenceReviewScene({ scene }: { scene: EvidenceReviewSceneData }) {
  const { state, caseFile, dispatch } = useGame();
  const [openId, setOpenId] = useState<string | null>(null);

  const open = (evidenceId: string) => {
    setOpenId(evidenceId);
    dispatch({ type: "DISCOVER_EVIDENCE", evidenceId });
  };

  const opened = openId ? evidenceById(caseFile, openId) : undefined;

  return (
    <section className="scene scene--evidence">
      <h2>Evidence Review</h2>
      <p className="dialogue">{scene.prompt}</p>

      <ul className="evidence-list">
        {scene.evidenceIds.map((id) => {
          const item = evidenceById(caseFile, id);
          if (!item) return null;
          const discovered = state.discoveredEvidence.includes(id);
          return (
            <li key={id}>
              <button type="button" onClick={() => open(id)} aria-label={`Inspect ${item.name}`}>
                {item.name} {discovered && <span aria-hidden="true">✓</span>}
              </button>
              <span className="summary">{item.summary}</span>
            </li>
          );
        })}
      </ul>

      {opened && (
        <article className="evidence-detail">
          <h3>{opened.name}</h3>
          <p>{opened.detail}</p>
        </article>
      )}

      <button type="button" onClick={() => dispatch({ type: "ADVANCE_SCENE" })}>
        Proceed to cross-examination
      </button>
    </section>
  );
}
