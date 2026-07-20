import { useEffect, useRef, useState } from "react";
import { useGame } from "../../store/GameContext";
import { characterById } from "../../store/selectors";
import type { CutsceneScene } from "../../types/case";
import { CutsceneFrame } from "../art/CutsceneFrame";

/** How long a line takes to type itself out, per character. */
const TYPE_MS = 26;

/**
 * A directed beat: the game takes the camera off the player for a few shots.
 *
 * Three things sell this as cinema rather than as another dialogue screen, and all three are
 * about taking control away and then giving it back:
 *
 *   1. The letterbox bars slide in for the duration (via `body[data-cinema]`, which the
 *      Atmosphere layer's bars watch). Losing screen real estate is the clearest possible
 *      signal that this is not a scene you can act in.
 *   2. Each shot pushes in slowly — a held camera creep, restarted on every cut by keying the
 *      frame on the shot id so React remounts it and the animation replays from zero.
 *   3. The line types itself. A player who taps through gets the whole line immediately
 *      (first tap completes, second advances), so this costs nothing in pacing but makes an
 *      unattended cutscene feel performed.
 *
 * Advancing is deliberately available on click, Space, and Enter, because a cutscene is the
 * one place a player is most likely to be leaning back rather than aiming at a button.
 */
export function Cutscene({ scene }: { scene: CutsceneScene }) {
  const { caseFile, dispatch } = useGame();
  const [shotIndex, setShotIndex] = useState(0);
  const [typed, setTyped] = useState(0);

  const shot = scene.shots[shotIndex];
  const isLast = shotIndex >= scene.shots.length - 1;
  const complete = shot ? typed >= shot.text.length : true;

  // Hold the letterbox for as long as this scene is mounted, and — critically — clear it on
  // unmount. A cutscene the player leaves mid-way must not strand the bars on screen.
  useEffect(() => {
    document.body.dataset.cinema = "on";
    return () => {
      delete document.body.dataset.cinema;
    };
  }, []);

  // The typewriter. Reset to zero on every cut, then step one character at a time.
  useEffect(() => {
    setTyped(0);
    if (!shot) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setTyped(shot.text.length);
      return;
    }

    const id = window.setInterval(() => {
      setTyped((n) => {
        if (n >= shot.text.length) {
          window.clearInterval(id);
          return n;
        }
        return n + 1;
      });
    }, TYPE_MS);

    return () => window.clearInterval(id);
  }, [shot]);

  // One advance path for pointer and keyboard alike: finish the line, or cut to the next shot.
  const advanceRef = useRef<() => void>(() => {});
  advanceRef.current = () => {
    if (!shot) return;
    if (!complete) {
      setTyped(shot.text.length);
      return;
    }
    if (isLast) dispatch({ type: "ADVANCE_SCENE" });
    else setShotIndex((i) => i + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        advanceRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!shot) return <p className="error">Cutscene "{scene.id}" has no shots.</p>;

  const speaker = shot.speakerId ? characterById(caseFile, shot.speakerId) : undefined;

  return (
    <section className="cut" onClick={() => advanceRef.current()}>
      {/* Keyed on the shot id so the push-in animation restarts on every cut. */}
      <div className="cut-frame" key={shot.id}>
        <CutsceneFrame frame={shot.frame} />
      </div>

      <div className={`cut-plate ${shot.caption ? "cut-plate--caption" : ""}`}>
        {speaker && !shot.caption && (
          <p className="cut-speaker">
            <span className="cut-speaker-name">{speaker.name}</span>
            <span className="cut-speaker-role">{speaker.role}</span>
          </p>
        )}

        {/* aria-live so a screen reader gets the finished line once rather than character by
            character; the visible text is the typed prefix, the announced text is the whole. */}
        <p className="cut-line">
          <span aria-hidden="true">
            {shot.text.slice(0, typed)}
            {!complete && <span className="cut-caret" />}
          </span>
          <span className="sr-only" aria-live="polite">
            {complete ? shot.text : ""}
          </span>
        </p>
      </div>

      <div className="cut-hud">
        <ol className="cut-dots" aria-hidden="true">
          {scene.shots.map((s, i) => (
            <li key={s.id} className={`cut-dot ${i === shotIndex ? "cut-dot--here" : ""} ${i < shotIndex ? "cut-dot--past" : ""}`} />
          ))}
        </ol>

        <button
          type="button"
          className="btn btn--ghost cut-skip"
          onClick={(e) => {
            e.stopPropagation();
            dispatch({ type: "ADVANCE_SCENE" });
          }}
        >
          Skip
        </button>
      </div>
    </section>
  );
}
