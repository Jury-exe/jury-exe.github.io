import { useState } from "react";
import { doubtLevel } from "../engine/jurors";
import { currentScene } from "../engine/sceneMachine";
import { useGame } from "../store/GameContext";
import { useShellNav } from "./App";
import { SceneBackdrop, backdropFor } from "./art/SceneBackdrop";
import { Dock } from "./Dock";
import { GavelIcon } from "./Icon";
import { SceneRouter } from "./SceneRouter";

/**
 * The frame the whole trial happens inside: one viewport, no page scroll. Only the scene
 * column and the dock scroll, so the caption bar and the doubt meter never leave the eye.
 */
export function Shell() {
  const { state, caseFile } = useGame();
  const { returnToMenu } = useShellNav();
  const [dockOpen, setDockOpen] = useState(false);

  const scene = currentScene(state, caseFile);
  const doubt = doubtLevel(state, caseFile);
  const index = caseFile.scenes.findIndex((s) => s.id === state.currentSceneId);
  const progress = Math.round(((index + 1) / caseFile.scenes.length) * 100);

  return (
    <div className="shell">
      <header className="bar">
        <div className="bar-id">
          <span className="glyph" aria-hidden="true">
            <GavelIcon />
          </span>
          <div>
            <h1>JURY.EXE</h1>
            <p>
              Commonwealth v. Brooks<span className="sep">/</span>
              {caseFile.charge}
            </p>
          </div>
        </div>

        <p className="bar-scene">
          <span className="bar-seat">SEAT 6</span>
          {scene?.title ?? "—"}
        </p>

        <div className="bar-meter">
          <div className="meter" role="img" aria-label={`Reasonable doubt at ${doubt} percent`}>
            <div className="meter-fill" style={{ width: `${doubt}%` }} />
            <div className="meter-mark" style={{ left: "50%" }} />
          </div>
          <p className="meter-label">
            REASONABLE DOUBT <strong>{doubt}</strong>
          </p>
        </div>

        <button
          type="button"
          className="btn btn--ghost bar-tools"
          onClick={() => setDockOpen((o) => !o)}
        >
          Tools
        </button>

        <button type="button" className="btn btn--ghost bar-menu" onClick={returnToMenu}>
          Menu
        </button>
      </header>

      <div className="progress" aria-hidden="true">
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <main className="stage">
        <SceneBackdrop kind={backdropFor(scene?.type ?? "")} />
        <div className="stage-scroll">
          <SceneRouter />
        </div>
        {/* Cross-fade through a held frame of Paper Warm on every scene change (§9.12). */}
        <div className="scene-veil" key={scene?.id} aria-hidden="true" />
      </main>

      <Dock open={dockOpen} onClose={() => setDockOpen(false)} />
    </div>
  );
}
