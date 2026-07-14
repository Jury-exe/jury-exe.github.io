import { useGame } from "../../store/GameContext";
import type { CourtroomScene as CourtroomSceneData } from "../../types/case";
import { Dialogue } from "../Dialogue";

/** Testimony, openings, closings — anything that is simply the court speaking. */
export function CourtroomScene({ scene }: { scene: CourtroomSceneData }) {
  const { dispatch } = useGame();

  return (
    <section className="scene">
      <header className="scene-head">
        <h2>{scene.title}</h2>
        {scene.phase && <p className="scene-phase">{scene.phase}</p>}
      </header>

      <Dialogue lines={scene.lines} onComplete={() => dispatch({ type: "ADVANCE_SCENE" })} />
    </section>
  );
}
