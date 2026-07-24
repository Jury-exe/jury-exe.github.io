import { useEffect, useMemo, useState } from "react";
import { doubtLevel } from "../engine/jurors";
import { currentScene } from "../engine/sceneMachine";
import { useGame } from "../store/GameContext";
import { StageFocusProvider, useStageFocus } from "../store/StageFocus";
import { characterById } from "../store/selectors";
import { useShellNav } from "./App";
import { backdropFor } from "./art/SceneBackdrop";
import { SceneStage3D } from "./art/SceneStage3D";
import { placeCourtroom } from "./art/seating";
import { Dock } from "./Dock";
import { DoubtMeter } from "./DoubtMeter";
import { GavelIcon } from "./Icon";
import { SceneRouter } from "./SceneRouter";

/**
 * The frame the whole trial happens inside: one viewport, no page scroll. The courtroom itself is
 * the stage now — a walkable 3D volume filling the frame — and the scene's dialogue and controls
 * ride in a caption console along the bottom, so the room is always the thing you are looking at.
 */
export function Shell() {
  return (
    <StageFocusProvider>
      <ShellBody />
    </StageFocusProvider>
  );
}

function ShellBody() {
  const { state, caseFile } = useGame();
  const { returnToMenu } = useShellNav();
  const { speakerId } = useStageFocus();
  const [dockOpen, setDockOpen] = useState(false);
  // The caption console can be flipped between three heights so a reader who wants the whole
  // testimony in view can have it, while the default keeps the room the star. Driven through a
  // body attribute so one CSS variable governs the panel height across every scene.
  const [captionSize, setCaptionSize] = useState<"snug" | "tall" | "full">("snug");
  useEffect(() => {
    document.body.dataset.caption = captionSize;
    return () => {
      delete document.body.dataset.caption;
    };
  }, [captionSize]);

  const scene = currentScene(state, caseFile);
  const doubt = doubtLevel(state, caseFile);
  const index = caseFile.scenes.findIndex((s) => s.id === state.currentSceneId);
  const progress = Math.round(((index + 1) / caseFile.scenes.length) * 100);

  const kind = backdropFor(scene?.type ?? "");

  // Which witness is up in the box: the sworn witness of a cross-examination, otherwise whoever
  // is currently speaking if they happen to be a witness.
  const activeWitnessId = useMemo(() => {
    if (scene?.type === "cross_examination") {
      return caseFile.testimonies.find((t) => t.id === scene.testimonyId)?.witnessId ?? null;
    }
    if (speakerId && characterById(caseFile, speakerId)?.side === "witness") return speakerId;
    return null;
  }, [scene, speakerId, caseFile]);

  const people = useMemo(
    () => (kind === "none" ? [] : placeCourtroom(caseFile, activeWitnessId)),
    [kind, caseFile, activeWitnessId],
  );

  const explore = kind !== "none";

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

        <DoubtMeter doubt={doubt} />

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

      <main className="stage" data-mode={explore ? "explore" : "flat"}>
        <SceneStage3D
          kind={kind}
          sceneId={scene?.id ?? "none"}
          people={people}
          activeSpeakerId={speakerId}
        />
        {explore && (
          <button
            type="button"
            className="caption-resize"
            title="Resize the caption panel"
            aria-label={`Caption panel size: ${captionSize}. Click to change.`}
            onClick={() =>
              setCaptionSize((s) => (s === "snug" ? "tall" : s === "tall" ? "full" : "snug"))
            }
          >
            <span className="caption-resize-glyph" aria-hidden="true" />
            {captionSize === "snug" ? "Enlarge text" : captionSize === "tall" ? "Larger still" : "Shrink text"}
          </button>
        )}
        <div className="stage-scroll">
          <SceneRouter />
        </div>
        {/* Cross-fade through a held frame on every scene change (§9.12). */}
        <div className="scene-veil" key={scene?.id} aria-hidden="true" />
      </main>

      <Dock open={dockOpen} onClose={() => setDockOpen(false)} />
    </div>
  );
}
