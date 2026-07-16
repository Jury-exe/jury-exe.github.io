import { useEffect, useState } from "react";
import { useGame } from "../../store/GameContext";
import { characterById } from "../../store/selectors";
import type { ChoiceScene as ChoiceSceneData } from "../../types/case";
import { Portrait } from "../Portrait";

/**
 * Every question the game asks the player directly: the bias poll, the jury-room votes,
 * how to read a fingerprint, and what the burden of proof actually means.
 *
 * A choice commits. The consequence is shown, and then it is in the record.
 */
export function ChoiceScene({ scene }: { scene: ChoiceSceneData }) {
  const { caseFile, dispatch } = useGame();
  const [chosen, setChosen] = useState<string | null>(null);

  const choose = (optionId: string, effects?: ChoiceSceneData["options"][number]["effects"]) => {
    setChosen(optionId);
    dispatch({ type: "CHOOSE_OPTION", sceneId: scene.id, optionId, effects });
  };

  const option = scene.options.find((o) => o.id === chosen);
  const graded = scene.correctOptionId !== undefined;
  const correct = graded && chosen === scene.correctOptionId;

  // 1–9 pick an option, matching the number printed on each card. Once a choice is committed
  // it stands, so the handler is inert afterwards — the same rule the buttons enforce.
  useEffect(() => {
    if (chosen !== null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      const n = Number(e.key);
      if (!Number.isInteger(n) || n < 1 || n > scene.options.length) return;
      e.preventDefault();
      const picked = scene.options[n - 1];
      choose(picked.id, picked.effects);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <section className="scene scene--choice">
      <header className="scene-head">
        <h2>{scene.title}</h2>
        <p className="scene-phase">Juror decision</p>
      </header>

      {scene.lines && scene.lines.length > 0 && (
        <ul className="chatter">
          {scene.lines.map((line, i) => {
            const speaker = line.speakerId ? characterById(caseFile, line.speakerId) : undefined;
            return (
              <li key={i}>
                <Portrait id={line.speakerId} size="sm" />
                <div>
                  <p className="line-speaker">{speaker?.name ?? "The room"}</p>
                  <p className="line-text">{line.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p className="prompt">{scene.prompt}</p>

      <ul className="options">
        {scene.options.map((o) => {
          const isChosen = chosen === o.id;
          const mark = !chosen
            ? ""
            : isChosen
              ? graded
                ? correct
                  ? "option--right"
                  : "option--wrong"
                : "option--chosen"
              : "option--dimmed";

          return (
            <li key={o.id}>
              <button
                type="button"
                className={`option ${mark}`}
                disabled={chosen !== null}
                onClick={() => choose(o.id, o.effects)}
              >
                {o.label}
              </button>
            </li>
          );
        })}
      </ul>

      {chosen && (
        <div className={`readout ${graded ? (correct ? "readout--right" : "readout--wrong") : ""}`}>
          {graded && (
            <h3>{correct ? "That is the law." : "That is not the law."}</h3>
          )}
          {option?.detail && <p>{option.detail}</p>}
          {graded && scene.explanation && (
            <p className="readout-teach">{scene.explanation}</p>
          )}
        </div>
      )}

      <div className="actions actions--sticky">
        <button
          type="button"
          className="btn btn--primary"
          disabled={chosen === null}
          onClick={() => dispatch({ type: "ADVANCE_SCENE" })}
        >
          Continue
        </button>
      </div>
    </section>
  );
}
