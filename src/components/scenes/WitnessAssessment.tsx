import { useGame } from "../../store/GameContext";
import { witnessById } from "../../store/selectors";
import type { WitnessAssessmentScene } from "../../types/case";
import { Portrait } from "../Portrait";

/** Five points on a scale, stored as 0-100 so scoring can compare it to the case's baseline. */
const RATINGS: { label: string; value: number }[] = [
  { label: "Highly credible", value: 90 },
  { label: "Mostly credible", value: 70 },
  { label: "Uncertain", value: 50 },
  { label: "Mostly unreliable", value: 30 },
  { label: "Highly unreliable", value: 10 },
];

export function WitnessAssessment({ scene }: { scene: WitnessAssessmentScene }) {
  const { state, caseFile, dispatch } = useGame();

  const witness = witnessById(caseFile, scene.witnessId);
  const rating = state.credibilityRatings[scene.witnessId];

  if (!witness) return <p className="error">Missing witness "{scene.witnessId}".</p>;

  return (
    <section className="scene scene--assess">
      <header className="scene-head">
        <h2>{scene.title}</h2>
        <p className="scene-phase">Private notes · not shown to the court</p>
      </header>

      <div className="witness-slab">
        <Portrait id={witness.id} />
        <div>
          <p className="witness-name">{witness.name}</p>
          <p className="witness-role">{witness.role}</p>
          <p className="witness-bio">{witness.bio}</p>
        </div>
      </div>

      <p className="prompt">How far do you trust this witness?</p>

      <ul className="options options--scale">
        {RATINGS.map((r) => (
          <li key={r.value}>
            <button
              type="button"
              className={`option ${rating === r.value ? "option--chosen" : ""}`}
              onClick={() =>
                dispatch({ type: "RATE_CREDIBILITY", witnessId: witness.id, rating: r.value })
              }
            >
              {r.label}
            </button>
          </li>
        ))}
      </ul>

      <div className="actions actions--sticky">
        <button
          type="button"
          className="btn btn--primary"
          disabled={rating === undefined}
          onClick={() => dispatch({ type: "ADVANCE_SCENE" })}
        >
          Record and continue
        </button>
      </div>
    </section>
  );
}
