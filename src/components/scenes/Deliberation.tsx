import { useEffect, useState } from "react";
import { callWorker } from "../../lib/workerClient";
import { useGame } from "../../store/GameContext";
import { deliberationSnapshot } from "../../store/selectors";
import type { DeliberationScene } from "../../types/case";
import { Portrait } from "../Portrait";

interface JurorLine {
  name: string;
  line: string;
  leaning: "guilty" | "not_guilty" | "undecided";
}

type Status = "idle" | "loading" | "live" | "fallback";

/**
 * The jury argues back — about the case the player actually built.
 *
 * The AI is additive. It gets a snapshot of what the player observed and NEVER the truth
 * key (selectors.deliberationSnapshot enforces that boundary), and if the call fails for
 * any reason the scene falls through to `scriptedLines`. A network blip must not soft-lock
 * a playthrough.
 */
export function Deliberation({ scene }: { scene: DeliberationScene }) {
  const { state, caseFile, dispatch } = useGame();
  const [lines, setLines] = useState<JurorLine[]>([]);
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    if (scene.mode !== "ai") {
      setStatus("fallback");
      return;
    }

    let cancelled = false;
    setStatus("loading");

    callWorker<{ jurors?: JurorLine[] }>({
      path: "deliberate",
      method: "POST",
      body: deliberationSnapshot(state, caseFile),
    })
      .then((res) => {
        if (cancelled) return;
        const jurors = res.jurors ?? [];
        setLines(jurors);
        setStatus(jurors.length > 0 ? "live" : "fallback");
      })
      .catch(() => {
        if (!cancelled) setStatus("fallback");
      });

    return () => {
      cancelled = true;
    };
    // The snapshot is taken once, when the jury sits down — not on every keystroke of state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene.id, scene.mode]);

  const jurorId = (name: string) =>
    caseFile.jurors.find((j) => j.name.toLowerCase().startsWith(name.toLowerCase().split(" ")[0]))
      ?.id;

  return (
    <section className="scene scene--deliberation">
      <header className="scene-head">
        <h2>{scene.title}</h2>
        <p className="scene-phase">
          {status === "loading"
            ? "The room is talking…"
            : status === "live"
              ? "Deliberation · live"
              : "Deliberation"}
        </p>
      </header>

      {scene.prompt && <p className="prompt">{scene.prompt}</p>}

      {status === "loading" && (
        <p className="empty">Six hours of argument, compressed. One moment.</p>
      )}

      {status === "live" && (
        <ul className="chatter">
          {lines.map((juror, i) => (
            <li key={i} className={`chatter--${juror.leaning}`}>
              <Portrait id={jurorId(juror.name)} size="sm" />
              <div>
                <p className="line-speaker">{juror.name}</p>
                <p className="line-text">{juror.line}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {status === "fallback" && (
        <ul className="chatter">
          {(scene.scriptedLines ?? []).map((line, i) => (
            <li key={i}>
              <div>
                <p className="line-text">{line}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="actions actions--sticky">
        <button
          type="button"
          className="btn btn--primary"
          disabled={status === "loading"}
          onClick={() => dispatch({ type: "ADVANCE_SCENE" })}
        >
          Call the vote
        </button>
      </div>
    </section>
  );
}
