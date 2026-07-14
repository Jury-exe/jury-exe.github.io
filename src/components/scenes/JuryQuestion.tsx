import { useGame } from "../../store/GameContext";
import { characterById, witnessById } from "../../store/selectors";
import type { JuryQuestionScene } from "../../types/case";
import { Portrait } from "../Portrait";

/**
 * The jury may submit questions through the judge — but not all of them. The scene's
 * `allowed` count is the whole design: what you ask costs you what you didn't.
 */
export function JuryQuestion({ scene }: { scene: JuryQuestionScene }) {
  const { state, caseFile, dispatch } = useGame();

  const witness = witnessById(caseFile, scene.witnessId);
  const asked = scene.options.filter((o) => state.questionsAsked.includes(o.id));
  const remaining = scene.allowed - asked.length;
  const spent = remaining <= 0;

  return (
    <section className="scene scene--question">
      <header className="scene-head">
        <h2>{scene.title}</h2>
        <p className="scene-phase">
          The judge will permit {scene.allowed} question{scene.allowed === 1 ? "" : "s"} to{" "}
          {witness?.name}
        </p>
      </header>

      <p className="prompt">
        You write on a slip of paper and pass it forward. The judge reads it, decides it is
        proper, and asks it in her own words.
      </p>

      <ul className="options">
        {scene.options.map((o) => {
          const isAsked = state.questionsAsked.includes(o.id);
          return (
            <li key={o.id}>
              <button
                type="button"
                className={`option ${isAsked ? "option--chosen" : spent ? "option--dimmed" : ""}`}
                disabled={isAsked || spent}
                onClick={() => dispatch({ type: "ASK_QUESTION", optionId: o.id, effects: o.effects })}
              >
                <span className="option-q">{o.question}</span>
              </button>
            </li>
          );
        })}
      </ul>

      {asked.length > 0 && (
        <div className="exchanges">
          {asked.map((o) => (
            <div key={o.id} className="readout">
              <ol className="transcript transcript--compact">
                {o.exchange.map((line, i) => {
                  const speaker = line.speakerId
                    ? characterById(caseFile, line.speakerId)
                    : undefined;

                  if (line.action || !speaker) {
                    return (
                      <li key={i} className="line line--action">
                        <p>{line.text}</p>
                      </li>
                    );
                  }

                  return (
                    <li key={i} className={`line line--${speaker.side}`}>
                      <Portrait id={line.speakerId} size="sm" />
                      <div>
                        <p className="line-speaker">{speaker.name}</p>
                        <p className="line-text">{line.text}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      )}

      <div className="actions actions--sticky">
        <button
          type="button"
          className="btn btn--primary"
          disabled={asked.length === 0}
          onClick={() => dispatch({ type: "ADVANCE_SCENE" })}
        >
          {spent ? "The witness is excused" : "Ask nothing further"}
        </button>
        <span className="counter">
          {remaining > 0
            ? `${remaining} question${remaining === 1 ? "" : "s"} remaining`
            : "No questions remaining"}
        </span>
      </div>
    </section>
  );
}
