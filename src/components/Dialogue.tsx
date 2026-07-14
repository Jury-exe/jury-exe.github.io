import { useEffect, useRef, useState } from "react";
import { useGame } from "../store/GameContext";
import { characterById } from "../store/selectors";
import type { DialogueLine } from "../types/case";
import { Portrait } from "./Portrait";

/**
 * A courtroom transcript that fills in as the player advances. Everything already said
 * stays on screen — a juror can look back at the line before, and so should the player.
 */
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
  const [shown, setShown] = useState(1);
  const endRef = useRef<HTMLDivElement>(null);

  const done = shown >= lines.length;

  // A new scene reuses this component, so reset the cursor when the script changes.
  useEffect(() => setShown(1), [lines]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [shown]);

  // Space and Enter advance, the way every visual novel has trained the player to expect.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== " " && e.key !== "Enter") return;
      if (e.target instanceof HTMLElement && e.target.tagName === "BUTTON") return;
      e.preventDefault();
      if (done) onComplete();
      else setShown((n) => n + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, onComplete]);

  return (
    <div className="dialogue">
      <ol className="transcript">
        {lines.slice(0, shown).map((line, i) => {
          const speaker = line.speakerId ? characterById(caseFile, line.speakerId) : undefined;

          if (line.action || !speaker) {
            return (
              <li key={i} className="line line--action">
                <p>{line.text}</p>
              </li>
            );
          }

          return (
            <li key={i} className={`line line--${speaker.side}`}>
              <Portrait id={line.speakerId} size="sm" />
              <div>
                <p className="line-speaker">
                  {speaker.name}
                  <span className="line-role">{speaker.role}</span>
                </p>
                <p className="line-text">{line.text}</p>
              </div>
            </li>
          );
        })}
        <div ref={endRef} />
      </ol>

      <div className="actions actions--sticky">
        {done ? (
          <button type="button" className="btn btn--primary" onClick={onComplete}>
            {completeLabel}
          </button>
        ) : (
          <>
            <button type="button" className="btn btn--primary" onClick={() => setShown((n) => n + 1)}>
              Next
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => setShown(lines.length)}>
              Skip to end
            </button>
            <span className="counter">
              {shown} / {lines.length}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
