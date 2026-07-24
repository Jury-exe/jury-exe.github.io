import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useGame } from "../store/GameContext";
import { useStageFocus } from "../store/StageFocus";
import { characterById } from "../store/selectors";
import type { DialogueLine } from "../types/case";
import { Portrait } from "./Portrait";

/**
 * The witness stand. One speaker holds the floor at a time, staged at portrait scale with the
 * room behind them, and their line types itself onto the record — because a transcript that
 * arrives all at once is a document, and a transcript that arrives a beat at a time is testimony.
 *
 * Everything already said is still recoverable: the full record slides up over the stage (§9.x
 * keeps the reading surface uncluttered by default, but a juror may always look back). The cast
 * strip along the top is the room — whoever has spoken in this scene stands there, and the
 * speaker holding the floor is the one at full value. Nobody is tinted by which side they serve.
 */

const CHAR_MS = 16; // typing cadence; a line lands in well under a second

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return reduced;
}

export function Dialogue({
  lines,
  onComplete,
  completeLabel = "Continue",
}: {
  lines: DialogueLine[];
  onComplete: () => void;
  completeLabel?: string;
}) {
  const { caseFile } = useGame();
  const { setFocus } = useStageFocus();
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState(0);
  const reduced = usePrefersReducedMotion();

  // The typing interval lives in a ref so a skip (Space while a line is still typing) can stop it
  // dead. Without this, the interval kept ticking after the skip and wrote the half-typed count
  // back over the completed line — the text visibly rewound and re-typed, which read as a glitch.
  const intervalRef = useRef<number | null>(null);

  const line: DialogueLine | undefined = lines[index];
  const text = line?.text ?? "";
  const speaker = line?.speakerId ? characterById(caseFile, line.speakerId) : undefined;
  const isAction = Boolean(line?.action) || !speaker;

  const typing = typed < text.length;
  const isLast = index >= lines.length - 1;

  // Everyone who speaks in this scene, in first-appearance order — the room as the player sees it.
  const cast = useMemo(() => {
    const ids: string[] = [];
    for (const l of lines) {
      if (l.speakerId && !l.action && !ids.includes(l.speakerId)) ids.push(l.speakerId);
    }
    return ids;
  }, [lines]);

  // A new script is a new scene: rewind the stand.
  useEffect(() => {
    setIndex(0);
  }, [lines]);

  // Tell the courtroom who holds the floor, so the key light and the nameplate find them and the
  // line reads in the caption bar. Action lines (stage directions) leave the room quiet.
  useEffect(() => {
    setFocus(isAction ? null : (line?.speakerId ?? null), isAction ? null : text);
  }, [index, isAction, line?.speakerId, text, setFocus]);
  useEffect(() => () => setFocus(null), [setFocus]);

  // Type the current line. Keyed on the index as well as the text, so two consecutive lines
  // that happen to read the same still each get typed rather than the second appearing whole.
  // Reduced motion gets every line immediately.
  useEffect(() => {
    if (reduced) {
      setTyped(text.length);
      return;
    }
    setTyped(0);
    let n = 0;
    const id = window.setInterval(() => {
      n += 1;
      setTyped(n);
      if (n >= text.length) {
        window.clearInterval(id);
        intervalRef.current = null;
      }
    }, CHAR_MS);
    intervalRef.current = id;
    return () => window.clearInterval(id);
  }, [text, index, reduced]);

  const advance = useCallback(() => {
    if (typing) {
      // First press completes the line, the way VNs have trained players. Kill the typing
      // interval first, or its next tick would overwrite the full text with the partial count.
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setTyped(text.length);
      return;
    }
    if (isLast) onComplete();
    else setIndex((i) => i + 1);
  }, [typing, text.length, isLast, onComplete]);

  // Advance from the world itself: Space/Enter, and a plain click in the 3D room (which the
  // walkable stage forwards as a `jxe-advance` event). The caption bar carries no buttons —
  // you drive the testimony from inside the courtroom, never by reaching out to a control.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== " " && e.key !== "Enter") return;
      if (e.target instanceof HTMLElement && e.target.tagName === "BUTTON") return;
      e.preventDefault();
      advance();
    };
    const onWorld = () => advance();
    window.addEventListener("keydown", onKey);
    window.addEventListener("jxe-advance", onWorld);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("jxe-advance", onWorld);
    };
  }, [advance]);

  return (
    <div className="dialogue">
      {cast.length > 1 && (
        <div className="cast" aria-hidden="true">
          {cast.map((id) => {
            const c = characterById(caseFile, id);
            const active = line?.speakerId === id && !isAction;
            return (
              <span key={id} className={`cast-member ${active ? "cast-member--floor" : ""}`}>
                <Portrait id={id} size="sm" />
                <span className="cast-name">{c?.name.split(" ").slice(-1)[0]}</span>
              </span>
            );
          })}
        </div>
      )}

      {/* The stand itself. Clicking anywhere on it advances — the whole surface is the button. */}
      <div
        className={`stand ${isAction ? "stand--action" : `stand--${speaker?.side ?? "court"}`}`}
        onClick={advance}
        role="presentation"
      >
        {!isAction && (
          <div className="stand-figure" key={line?.speakerId}>
            <Portrait id={line?.speakerId} size="stage" />
          </div>
        )}

        <div className="say">
          {!isAction && (
            <p className="say-plate">
              <span className="say-name">{speaker?.name}</span>
              <span className="say-role">{speaker?.role}</span>
            </p>
          )}
          <p className={`say-text ${isAction ? "say-text--action" : ""}`}>
            {text.slice(0, typed)}
            <span className={`caret ${typing ? "caret--on" : ""}`} aria-hidden="true" />
          </p>
          {!typing && (
            <span className="say-hint" aria-hidden="true">
              {isLast ? completeLabel : "click, space or ↵"}
            </span>
          )}
        </div>
      </div>

      {/* No buttons: the caption is text only. Progress reads as beads, and advancing happens in
          the room — click anywhere, or press Space. */}
      <div className="say-foot" aria-hidden="true">
        <span className="say-beads">
          {lines.map((_, i) => (
            <span key={i} className={`say-bead ${i === index ? "say-bead--here" : ""} ${i < index ? "say-bead--past" : ""}`} />
          ))}
        </span>
        <span className="say-foot-hint">{isLast ? completeLabel : "Click or press Space"}</span>
      </div>
    </div>
  );
}
