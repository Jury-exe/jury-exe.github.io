import { useState } from "react";
import { useGame } from "../../store/GameContext";
import { suspectById, witnessById } from "../../store/selectors";
import type { CourtroomScene as CourtroomSceneData } from "../../types/case";

/** Sequential dialogue with a speaker portrait. Advances line by line, then to next scene. */
export function CourtroomScene({ scene }: { scene: CourtroomSceneData }) {
  const { caseFile, dispatch } = useGame();
  const [line, setLine] = useState(0);

  const speaker = scene.speakerId
    ? (witnessById(caseFile, scene.speakerId) ?? suspectById(caseFile, scene.speakerId))
    : undefined;

  const isLastLine = line >= scene.lines.length - 1;

  const advance = () => {
    if (isLastLine) dispatch({ type: "ADVANCE_SCENE" });
    else setLine((n) => n + 1);
  };

  return (
    <section className="scene scene--courtroom">
      {speaker && <h2 className="speaker">{speaker.name}</h2>}
      <p className="dialogue">{scene.lines[line]}</p>
      <button type="button" onClick={advance}>
        {isLastLine ? "Continue" : "Next"}
      </button>
      <p className="progress">
        {line + 1} / {scene.lines.length}
      </p>
    </section>
  );
}
