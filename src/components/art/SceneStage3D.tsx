import { Component, lazy, Suspense, type ReactNode } from "react";
import type { Backdrop } from "./SceneBackdrop";
import { SceneStage } from "./SceneStage";
import type { Placed } from "./WalkableCourtroom";

/**
 * The stage a scene is played on — now the walkable, lit courtroom the player stands inside,
 * with a guaranteed fall-back and split off the main bundle.
 *
 * The room is a real first-person volume (WalkableCourtroom), but it must never be the reason a
 * playthrough breaks or the reason the title screen ships three.js. Two guards:
 *
 *   1. LAZY. three.js (~350 kB gzip) is dynamically imported, so it only downloads once a run
 *      actually reaches a scene with a room. Until it arrives, the flat-SVG SceneStage stands in.
 *   2. BOUNDARY. Any failure from the 3D layer (no WebGL, lost context, an old machine) is caught
 *      and drops back to the SVG stage for good — the game stays fully playable either way.
 */
const WalkableCourtroom = lazy(() =>
  import("./WalkableCourtroom").then((m) => ({ default: m.WalkableCourtroom })),
);

class StageBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function SceneStage3D({
  kind,
  sceneId,
  people,
  activeSpeakerId,
}: {
  kind: Backdrop;
  sceneId: string;
  people: Placed[];
  activeSpeakerId: string | null;
}) {
  if (kind === "none") return null;
  const fallback = <SceneStage kind={kind} sceneId={sceneId} />;
  return (
    <StageBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <WalkableCourtroom kind={kind} people={people} activeSpeakerId={activeSpeakerId} />
      </Suspense>
    </StageBoundary>
  );
}
