import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useGame } from "../store/GameContext";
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
const AUTO_HOLD_MS = 1100; // beat between lines when the player hands over the pacing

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
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState(0);
  const [auto, setAuto] = useState(false);
  const [recordOpen, setRecordOpen] = useState(false);
  const reduced = usePrefersReducedMotion();
  const recordEnd = useRef<HTMLDivElement>(null);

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
    setRecordOpen(false);
  }, [lines]);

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
      if (n >= text.length) window.clearInterval(id);
    }, CHAR_MS);
    return () => window.clearInterval(id);
  }, [text, index, reduced]);

  const advance = useCallback(() => {
    if (typing) {
      setTyped(text.length); // first press completes the line, the way VNs have trained players
      return;
    }
    if (isLast) onComplete();
    else setIndex((i) => i + 1);
  }, [typing, text.length, isLast, onComplete]);

  // Hands-off pacing: hold a beat after each finished line, then move on. Stops at the last line
  // so the scene never advances itself out from under the player.
  useEffect(() => {
    if (!auto || typing || isLast) return;
    const id = window.setTimeout(() => setIndex((i) => i + 1), AUTO_HOLD_MS);
    return () => window.clearTimeout(id);
  }, [auto, typing, isLast, index]);

  // Space and Enter advance, the way every visual novel has trained the player to expect.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== " " && e.key !== "Enter") return;
      if (e.target instanceof HTMLElement && e.target.tagName === "BUTTON") return;
      e.preventDefault();
      advance();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [advance]);

  useEffect(() => {
    if (recordOpen) recordEnd.current?.scrollIntoView({ block: "end" });
  }, [recordOpen, index]);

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

      <div className="actions actions--stand">
        <button type="button" className="btn btn--primary" onClick={advance}>
          {typing ? "Skip line" : isLast ? completeLabel : "Next"}
        </button>

        {!isLast && (
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              setAuto(false);
              setIndex(lines.length - 1);
            }}
          >
            Skip to end
          </button>
        )}

        <button
          type="button"
          className="btn btn--ghost"
          aria-pressed={auto}
          onClick={() => setAuto((a) => !a)}
        >
          {auto ? "Auto on" : "Auto"}
        </button>

        <button
          type="button"
          className="btn btn--ghost"
          aria-expanded={recordOpen}
          onClick={() => setRecordOpen((o) => !o)}
        >
          Record
        </button>

        <span className="counter">
          {index + 1} / {lines.length}
        </span>
      </div>

      {recordOpen && (
        <div className="record" role="log">
          <p className="record-head">The record so far</p>
          <ol className="transcript transcript--compact">
            {lines.slice(0, index + 1).map((l, i) => {
              const s = l.speakerId ? characterById(caseFile, l.speakerId) : undefined;
              if (l.action || !s) {
                return (
                  <li key={i} className="line line--action">
                    <p>{l.text}</p>
                  </li>
                );
              }
              return (
                <li key={i} className={`line line--${s.side}`}>
                  <Portrait id={l.speakerId} size="sm" />
                  <div>
                    <p className="line-speaker">
                      {s.name}
                      <span className="line-role">{s.role}</span>
                    </p>
                    <p className="line-text">{l.text}</p>
                  </div>
                </li>
              );
            })}
            <div ref={recordEnd} />
          </ol>
        </div>
      )}
    </div>
  );
}
