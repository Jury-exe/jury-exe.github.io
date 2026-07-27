import { currentScene } from "../engine/sceneMachine";
import { useGame } from "../store/GameContext";
import { SceneBackdrop, backdropFor } from "./art/SceneBackdrop";
import { Dock } from "./Dock";
import { SceneRouter } from "./SceneRouter";

/**
 * The frame the whole trial happens inside: one viewport, no page scroll. Only the scene
 * column and the dock scroll.
 */
export function Shell() {
  const { state, caseFile } = useGame();

  const scene = currentScene(state, caseFile);

  return (
    <div className="shell">
      <main className="stage">
        <SceneBackdrop kind={backdropFor(scene?.type ?? "")} />
        <div className="stage-scroll">
          <SceneRouter />
        </div>
        {/* Cross-fade through a held frame of Paper Warm on every scene change (§9.12). */}
        <div className="scene-veil" key={scene?.id} aria-hidden="true" />
      </main>

      <Dock open={false} onClose={() => undefined} />
    </div>
  );
}
