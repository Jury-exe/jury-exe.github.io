import { useEffect, useRef } from "react";
import { BackdropLayers, StageDefs, type Backdrop } from "./SceneBackdrop";

/**
 * The camera. The room (BackdropLayers) is authored as three depth planes; this component
 * puts them in a perspective world and moves them so the flat noir panel reads as a space the
 * player is sitting inside.
 *
 * Two motions, both cheap and both off the React render path:
 *
 *   1. PARALLAX. The pointer's position in the viewport nudges each plane by a multiple of its
 *      depth — the near rail slides most, the window wall least — so the set has volume and the
 *      player's own movement looks around the room a little. Written straight to CSS custom
 *      properties on the world element via a damped rAF loop; the loop parks itself when the
 *      pointer stops, so an idle stage costs nothing.
 *
 *   2. DOLLY. On every scene change the world is remounted (keyed on sceneId) and pushes in
 *      from slightly back — a held camera creep toward the new shot. Paired with the black
 *      scene-veil cut in Shell, this reads as a cut to a new setup rather than a page swap.
 *
 * Reduced motion disables both: the planes render composed and still. Nothing here is
 * interactive or announced — it is the set the actors stand in.
 */

/** How far each plane travels at the pointer's extreme, in px. Depth is the story. */
const DEPTH_PX = { far: 8, mid: 20, near: 40 } as const;
/** How fast the world chases the pointer. Low = heavier, more cinematic camera. */
const EASE = 0.09;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function SceneStage({ kind, sceneId }: { kind: Backdrop; sceneId: string }) {
  const worldRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (kind === "none" || prefersReducedMotion()) return;

    // target = where the pointer says the camera should look; cur = where it actually is.
    const target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    let raf = 0;

    const loop = () => {
      // Read the live node every frame: the world div remounts on each scene change (it is
      // keyed on the scene id to replay the dolly), so a captured reference would go stale and
      // we would be writing the camera onto a detached node.
      const world = worldRef.current;
      if (!world) {
        raf = 0;
        return;
      }
      cur.x += (target.x - cur.x) * EASE;
      cur.y += (target.y - cur.y) * EASE;
      world.style.setProperty("--parx", cur.x.toFixed(4));
      world.style.setProperty("--pary", cur.y.toFixed(4));
      // Keep chasing until we have effectively arrived, then sleep — no idle rAF churn.
      if (Math.abs(target.x - cur.x) > 0.0006 || Math.abs(target.y - cur.y) > 0.0006) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = 0;
      }
    };

    const wake = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      target.x = (e.clientX / window.innerWidth - 0.5) * 2;
      target.y = (e.clientY / window.innerHeight - 0.5) * 2;
      wake();
    };
    // Recentre gently when the pointer leaves — the camera settles back to the composed shot.
    const onLeave = () => {
      target.x = 0;
      target.y = 0;
      wake();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [kind]);

  if (kind === "none") return null;

  return (
    <div className="stagecam" aria-hidden="true">
      <StageDefs />
      {/* Keyed on the scene id so the dolly-in replays on every scene change. */}
      <div
        className="stagecam-world"
        key={sceneId}
        ref={worldRef}
        style={
          {
            "--depth-far": DEPTH_PX.far,
            "--depth-mid": DEPTH_PX.mid,
            "--depth-near": DEPTH_PX.near,
          } as React.CSSProperties
        }
      >
        <BackdropLayers kind={kind} />
      </div>
    </div>
  );
}
