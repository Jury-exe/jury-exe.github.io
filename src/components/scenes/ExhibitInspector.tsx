import { Component, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { EvidenceItem } from "../../types/case";
import { ExhibitArt } from "../art/ExhibitArt";
import { Exhibit3D } from "../art/Exhibit3D";

/**
 * The 3D handle, guarded. WebGL can be missing or lost; inspection must never take the app down
 * with it, so any failure in the 3D layer drops back to the flat plate — the same fall-back
 * guarantee the rest of the build makes.
 */
class Handle3DBoundary extends Component<{ item: EvidenceItem }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render(): ReactNode {
    if (this.state.failed) {
      return <ExhibitArt item={this.props.item} className="loupe-art" />;
    }
    return <Exhibit3D item={this.props.item} />;
  }
}

/**
 * The loupe. Presenting an exhibit as a paragraph of `detail` is reading; an exhibit you can
 * pick up, turn under a magnifier, and pick apart is EVIDENCE. This is the hands-on register
 * the jury-room ask needs — the one screen where the player physically works an object rather
 * than clicking Next past a description of it.
 *
 * Three interactions, all direct-write (no rAF, so it stays smooth even in a backgrounded tab):
 *
 *   1. THE LENS. A loupe tracks the pointer across the exhibit, magnifying the art around the
 *      point under the cursor. Two copies of the same illustration — a base plate and a scaled
 *      copy clipped to the lens circle — kept in register by writing transforms straight to the
 *      DOM on pointermove. On touch it drags.
 *   2. THE DOSSIER. Type, chain-of-custody tags, and the source's reliability are laid out as a
 *      case file beside the object, the reliability as a bar rather than a number so an
 *      unreliable source reads at a glance.
 *   3. THE MARKS. The player can drop a numbered mark anywhere on the exhibit — the gesture of
 *      a juror pointing at the thing that bothers them. Marks persist for the session on the
 *      item so re-opening the loupe brings them back.
 *
 * Purely local: it discovers nothing and dispatches nothing. Discovery already happened when
 * the card was opened; this is inspection, not acquisition.
 */

/** How hard the loupe magnifies. */
const ZOOM = 2.6;
/** Lens radius in px. */
const R = 92;

/** Session-lived marks, keyed by exhibit id, so closing and reopening the loupe keeps them. */
const MARKS = new Map<string, { x: number; y: number }[]>();
/** Which findings the player has uncovered, keyed by exhibit id — so an exhibit you worked stays
 *  worked when you set it down and pick it back up. */
const FOUND = new Map<string, number>();

function typeLabel(t: EvidenceItem["type"]): string {
  return t.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * The exhibit's `detail` is the deep read — the card only ever showed the one-line `summary`, so
 * the detail is genuinely information the player has not seen. Rather than dump it as a paragraph,
 * it is broken into its sentences and handed over one at a time as the player works the exhibit:
 * examining is how you turn a caption into evidence. No case facts are invented here — every
 * finding is a sentence the author already wrote.
 */
function findingsFor(item: EvidenceItem): string[] {
  const sentences =
    item.detail
      .replace(/\s+/g, " ")
      .trim()
      .match(/[^.!?]+[.!?]+["']?/g)
      ?.map((s) => s.trim())
      .filter(Boolean) ?? [];
  return sentences.length > 0 ? sentences : [item.detail.trim()];
}

export function ExhibitInspector({ item, onClose }: { item: EvidenceItem; onClose: () => void }) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const lensRef = useRef<HTMLDivElement | null>(null);
  const scaledRef = useRef<HTMLDivElement | null>(null);
  const [lensOn, setLensOn] = useState(false);
  const [marking, setMarking] = useState(false);
  // Two registers for working the object: the flat loupe (magnify + mark) it always had, and a
  // real 3D handle where the exhibit is a thing you pick up and turn over. Additive — the loupe
  // stays the default, so nothing authored is lost and the scene never depends on WebGL.
  const [mode, setMode] = useState<"examine" | "handle">("examine");
  const [marks, setMarks] = useState<{ x: number; y: number }[]>(() => MARKS.get(item.id) ?? []);

  // The findings the exhibit yields, and how many the player has turned up so far. Restored from
  // the session store so re-opening the loupe keeps what was already uncovered.
  const findings = useMemo(() => findingsFor(item), [item]);
  const [foundCount, setFoundCount] = useState<number>(() => FOUND.get(item.id) ?? 0);
  const revealNext = useCallback(() => {
    setFoundCount((c) => Math.min(findings.length, c + 1));
  }, [findings.length]);

  // Keep the module-level stores in step with what the player has dropped / uncovered.
  useEffect(() => {
    MARKS.set(item.id, marks);
  }, [item.id, marks]);
  useEffect(() => {
    FOUND.set(item.id, foundCount);
  }, [item.id, foundCount]);

  // Move the loupe to a client point. Positions the lens window over the cursor and offsets the
  // magnified copy so the art point under the cursor stays put — a real magnifier, not a zoom.
  const moveLens = useCallback((clientX: number, clientY: number) => {
    const stage = stageRef.current;
    const lens = lensRef.current;
    const scaled = scaledRef.current;
    if (!stage || !lens || !scaled) return;
    const rect = stage.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    lens.style.left = `${x - R}px`;
    lens.style.top = `${y - R}px`;
    // The scaled copy fills the stage; scale it about the cursor point, then shift it up into
    // the lens window so the same point sits at the lens centre.
    scaled.style.transformOrigin = `${x}px ${y}px`;
    scaled.style.transform = `translate(${-(x - R)}px, ${-(y - R)}px) scale(${ZOOM})`;
  }, []);

  const onPointerMove = (e: React.PointerEvent) => {
    if (marking) return;
    setLensOn(true);
    moveLens(e.clientX, e.clientY);
    // Working the magnifier over the exhibit is itself an act of investigation: the first pass
    // under the lens turns up the first thing there is to see.
    if (foundCount === 0) revealNext();
  };

  const dropMark = (e: React.PointerEvent) => {
    if (!marking) return;
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMarks((m) => [...m, { x, y }]);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div
      className="loupe-scrim"
      role="dialog"
      aria-modal="true"
      aria-label={`Examine exhibit: ${item.name}`}
      onClick={onClose}
    >
      <div className="loupe" onClick={(e) => e.stopPropagation()}>
        {/* The object. Two registers: the flat loupe, or the exhibit in 3D you turn over. */}
        <div className="loupe-stage-wrap">
          <div className="loupe-modes" role="tablist" aria-label="How to inspect the exhibit">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "examine"}
              className={`loupe-mode ${mode === "examine" ? "loupe-mode--on" : ""}`}
              onClick={() => setMode("examine")}
            >
              Examine
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "handle"}
              className={`loupe-mode ${mode === "handle" ? "loupe-mode--on" : ""}`}
              onClick={() => {
                setMarking(false);
                setMode("handle");
              }}
            >
              Handle in 3D
            </button>
          </div>

          {mode === "handle" ? (
            <div className="loupe-stage loupe-stage--3d">
              <Handle3DBoundary item={item} />
            </div>
          ) : (
            <div
              ref={stageRef}
              className={`loupe-stage ${lensOn ? "loupe-stage--live" : ""} ${marking ? "loupe-stage--marking" : ""}`}
              onPointerMove={onPointerMove}
              onPointerLeave={() => setLensOn(false)}
              onPointerDown={dropMark}
            >
              <div className="loupe-plate">
                <ExhibitArt item={item} className="loupe-art" />
              </div>

              {/* The loupe window — a scaled copy of the same art, clipped to the circle. */}
              <div ref={lensRef} className="loupe-lens" aria-hidden="true">
                <div ref={scaledRef} className="loupe-lens-scaled">
                  <ExhibitArt item={item} className="loupe-art" />
                </div>
              </div>

              {/* The player's marks — a juror pointing at what bothers them. */}
              {marks.map((m, i) => (
                <button
                  key={i}
                  type="button"
                  className="loupe-mark"
                  style={{ left: `${m.x}%`, top: `${m.y}%` }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setMarks((arr) => arr.filter((_, j) => j !== i));
                  }}
                  title="Remove mark"
                >
                  {i + 1}
                </button>
              ))}

              <p className="loupe-hint" aria-hidden="true">
                {marking ? "Tap the exhibit to mark it" : "Move to examine"}
              </p>
            </div>
          )}
        </div>

        {/* The dossier. */}
        <div className="loupe-file">
          <p className="loupe-kicker">Exhibit</p>
          <h3 className="loupe-name">{item.name}</h3>
          <p className="loupe-type">{typeLabel(item.type)}</p>

          <p className="loupe-detail loupe-detail--summary">{item.summary}</p>

          {/* Investigation. Findings are uncovered one at a time — by working the magnifier over
              the exhibit, or by examining the next thing directly — so inspecting an exhibit
              yields information rather than just enlarging a picture of it. */}
          <div className="loupe-find">
            <p className="loupe-find-head">
              <span>What you turn up</span>
              <span className="loupe-find-count">
                {foundCount}/{findings.length}
              </span>
            </p>
            <ol className="loupe-find-list">
              {findings.slice(0, foundCount).map((f, i) => (
                <li key={i} className="loupe-find-item">
                  {f}
                </li>
              ))}
            </ol>
            {foundCount < findings.length ? (
              <button type="button" className="btn btn--ghost loupe-find-more" onClick={revealNext}>
                <span className="loupe-find-lens" aria-hidden="true" />
                {foundCount === 0 ? "Examine the exhibit" : "Look closer"}
              </button>
            ) : (
              <p className="loupe-find-done">You have examined this exhibit as far as it goes.</p>
            )}
          </div>

          {item.reliability !== undefined && (
            <div className="loupe-reliability">
              <p className="loupe-reliability-head">
                Source reliability<span>{item.reliability}%</span>
              </p>
              <div className="loupe-bar">
                <div className="loupe-bar-fill" style={{ width: `${item.reliability}%` }} />
              </div>
            </div>
          )}

          {item.tags.length > 0 && (
            <ul className="loupe-tags">
              {item.tags.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}

          <div className="loupe-actions">
            {mode === "examine" && (
              <button
                type="button"
                className={`btn btn--flag ${marking ? "" : "btn--ghost"}`}
                aria-pressed={marking}
                onClick={() => setMarking((v) => !v)}
              >
                {marking ? "Done marking" : marks.length ? `Marks (${marks.length})` : "Mark it"}
              </button>
            )}
            <button type="button" className="btn btn--primary" onClick={onClose}>
              Set it down
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
