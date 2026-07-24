import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { currentStatement, getTestimony, statementCount } from "../../engine/sceneMachine";
import { useGame } from "../../store/GameContext";
import { useStageFocus } from "../../store/StageFocus";
import { discoveredEvidence, witnessById } from "../../store/selectors";
import { logEvent } from "../../telemetry/telemetry";
import type { CrossExaminationScene } from "../../types/case";
import { ExhibitArt } from "../art/ExhibitArt";
import { Portrait } from "../Portrait";

/**
 * THE CORE LOOP — sworn testimony, running live.
 *
 * The old version was a transcript with a Next button: the witness waited politely while you
 * read, considered, and clicked. Nothing was ever at stake in the moment. Now the testimony
 * plays on a clock. Each line has an objection window, and when it closes the line is on the
 * record — a contradiction you had the evidence for but did not raise in time is simply gone.
 *
 * The clock is the whole design, so everything else is built to make it fair:
 *
 *   — The window scales with the length of the line (READ_MS_PER_CHAR) with a generous floor,
 *     so a long statement is never a reading-speed test.
 *   — OBJECT stops time dead. The moment you commit, the frame freezes and the room goes
 *     quiet while you pick your document; you are never choosing evidence against a clock.
 *     Pressing freezes it too. The clock only runs while you are doing nothing.
 *   — A line with no contradiction on it cannot be "missed" — the miss is recorded but the
 *     debrief only counts lines that were actually catchable.
 *   — Walking the record back (Back) is still allowed; the clock does not restart on a line
 *     you have already resolved, so review is free and only live lines are tense.
 *
 * Every outcome still comes from the reducer. This component only dispatches.
 */

/** Reading budget per character of the statement, on top of the floor. */
const READ_MS_PER_CHAR = 42;
/** Nobody gets less than this, however short the line. */
const WINDOW_FLOOR_MS = 4200;
/** The last stretch of the window, where the UI starts shouting. */
const URGENT_FRACTION = 0.32;

export function CrossExamination({ scene }: { scene: CrossExaminationScene }) {
  const { state, caseFile, dispatch } = useGame();
  const { setFocus } = useStageFocus();
  const [pressed, setPressed] = useState(false);
  const [boardOpen, setBoardOpen] = useState(false);
  const [miss, setMiss] = useState<string | null>(null);
  /**
   * 1 → 0 as the objection window closes.
   *
   * This is deliberately NOT React state. It used to be, and it was the single worst
   * performance bug in the game: a setState per animation frame re-rendered this entire
   * scene — both portraits, the tick list, and (while the board was open) every illustrated
   * exhibit SVG — sixty times a second, which is what made testimony and the objection
   * board crawl. The clock now writes `transform` straight onto the fill element and the
   * component re-renders only when something an audience can act on actually changes.
   */
  const fuseRef = useRef(1);
  const fillRef = useRef<HTMLDivElement | null>(null);
  /** Latched once per line when the window enters its last stretch — one render, not sixty. */
  const [urgentNow, setUrgentNow] = useState(false);
  const [streak, setStreak] = useState(0);
  const [flash, setFlash] = useState<"hit" | "miss" | null>(null);

  /**
   * The clock does not arm until the player says they are ready — §1.3. The old version
   * started the fuse on mount, so arriving from the static evidence locker into a live clock
   * burned the first (often required) contradiction before the player understood the mechanic,
   * injecting UI-transition noise straight into the primary behavioural measure. A "witness
   * sworn — begin" gate makes the first line as fair as every other one. Armed once per scene.
   */
  const [armed, setArmed] = useState(false);

  /**
   * Reduced motion opens the objection window forever — the clock is motion-driven tension and
   * a player who asked for less of it gets an untimed read. §2.3: that is a *different* game, so
   * it must be a logged, controlled condition, not a silent between-subjects confound. Detected
   * once and recorded (also recorded on the session at onboarding via `timingMode`).
   */
  const untimed = useMemo(
    () =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );

  /** When the live window on the current line opened — for time-to-object / time-to-miss. */
  const lineStartRef = useRef<number>(0);

  const testimony = getTestimony(caseFile, scene.testimonyId);
  const stmt = currentStatement(state, caseFile, scene.testimonyId);
  const witness = testimony ? witnessById(caseFile, testimony.witnessId) : undefined;

  const index = state.statementIndex[scene.testimonyId] ?? 0;

  const found = stmt ? state.contradictionsFound.includes(stmt.id) : false;
  const missed = stmt ? state.missedStatements.includes(stmt.id) : false;
  /** A line is live only while it is still open to challenge. */
  const live = Boolean(stmt) && !found && !missed;
  /** Time stops the instant the player commits to an action. */
  const frozen = boardOpen || pressed;

  // A new line is a clean slate: last line's press response must not bleed into this one.
  useEffect(() => {
    setPressed(false);
    setMiss(null);
    setBoardOpen(false);
    setUrgentNow(false);
    fuseRef.current = 1;
    if (fillRef.current) fillRef.current.style.transform = "scaleX(1)";
  }, [index, scene.testimonyId]);

  const windowMs = stmt ? Math.max(WINDOW_FLOOR_MS, stmt.text.length * READ_MS_PER_CHAR) : 0;

  const expire = useCallback(() => {
    if (!stmt) return;
    setFlash("miss");
    setStreak(0);
    logEvent(
      "objection.timeout",
      { statementId: stmt.id, catchable: stmt.contradictedByEvidenceIds.length > 0, windowMs },
      scene.id,
    );
    dispatch({ type: "MISS_STATEMENT", testimonyId: scene.testimonyId, statementId: stmt.id });
  }, [dispatch, scene.id, scene.testimonyId, stmt, windowMs]);

  /**
   * The clock. Driven by wall-clock deltas rather than by counting ticks, so a backgrounded
   * tab or a slow frame can't quietly hand the player extra seconds — and so freezing is
   * exact: while `frozen` the effect simply isn't running, and it resumes from the fuse value
   * it left off at rather than from where the wall clock has drifted to.
   */
  useEffect(() => {
    // The window on a live line only opens once the player has armed the scene (§1.3).
    if (!armed || !live || frozen || windowMs === 0) return;

    // Reduced motion == untimed read. The window simply never closes; recorded as a controlled
    // condition (§2.3) rather than silently changing the independent variable.
    if (untimed) return;

    lineStartRef.current = performance.now();

    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = now - last;
      last = now;

      const next = fuseRef.current - dt / windowMs;
      fuseRef.current = next <= 0 ? 0 : next;

      // transform-only write: no layout, no React work.
      if (fillRef.current) {
        fillRef.current.style.transform = `scaleX(${fuseRef.current})`;
      }

      if (next <= 0) {
        expire();
        return;
      }

      // The only per-frame state change, and it fires at most once per line: crossing into
      // the urgent stretch, which the red rim and the pulsing bar key off of.
      if (fuseRef.current < URGENT_FRACTION) setUrgentNow(true);

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [armed, untimed, live, frozen, windowMs, expire, index, scene.testimonyId]);

  // Objection is the game's one accusatory act, so it gets the keyboard shortcut a player
  // will actually reach for under pressure.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "o" && live && !boardOpen) {
        e.preventDefault();
        setBoardOpen(true);
      }
      if (e.key === "Escape" && boardOpen) setBoardOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [live, boardOpen]);

  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(null), 700);
    return () => window.clearTimeout(id);
  }, [flash]);

  // The sworn witness holds the floor for the whole cross — keep the box lit on them and their
  // live line mirrored into the caption bar.
  useEffect(() => {
    setFocus(testimony?.witnessId ?? null, stmt?.text ?? null);
  }, [testimony?.witnessId, stmt?.text, setFocus]);
  useEffect(() => () => setFocus(null), [setFocus]);

  if (!testimony || !stmt) {
    return <p className="error">Missing testimony "{scene.testimonyId}".</p>;
  }

  const total = statementCount(caseFile, scene.testimonyId);
  const isLast = index >= total - 1;
  const board = discoveredEvidence(state, caseFile);
  const flagged = state.biasFlags[stmt.id] === true;
  const urgent = live && !frozen && urgentNow;

  const present = (evidenceId: string) => {
    const hit = stmt.contradictedByEvidenceIds.includes(evidenceId);
    setBoardOpen(false);
    setMiss(hit ? null : "That document does not touch this line. The room notices.");
    setFlash(hit ? "hit" : "miss");
    setStreak((s) => (hit ? s + 1 : 0));
    // Time-to-object is a mechanism variable (§4/§5): how long belief revision took, not just
    // whether it landed. Zero when the read was untimed.
    logEvent(
      "objection.present",
      {
        statementId: stmt.id,
        evidenceId,
        hit,
        timeToObjectMs: untimed || !lineStartRef.current ? null : Math.round(performance.now() - lineStartRef.current),
      },
      scene.id,
    );
    dispatch({ type: "PRESENT_EVIDENCE", testimonyId: scene.testimonyId, evidenceId });
  };

  return (
    <section
      className={`scene scene--cross ${urgent ? "scene--urgent" : ""} ${flash ? `scene--flash-${flash}` : ""}`}
    >
      <header className="scene-head">
        <h2>{scene.title}</h2>
        <p className="scene-phase">
          Sworn testimony · line {index + 1} of {total}
          {streak >= 2 && <span className="streak">{streak} clean</span>}
        </p>
      </header>

      {/* The fuse. Sits directly under the header, full width, so it is impossible to be
          watching the witness and not also be watching the clock. */}
      <div
        className={`fuse ${!live ? "fuse--spent" : ""} ${frozen ? "fuse--held" : ""} ${urgent ? "fuse--urgent" : ""}`}
        role="timer"
        aria-label="Time remaining to object"
      >
        {/* Owned by the rAF loop above, not by React — the initial transform is the only one
            React ever writes, and it is re-armed per line by the reset effect. */}
        <div
          ref={fillRef}
          className="fuse-fill"
          style={{ transform: `scaleX(${live ? fuseRef.current : 0})` }}
        />
        <span className="fuse-label">
          {!live ? (found ? "ON THE RECORD" : "LINE STANDS") : frozen ? "HELD" : "OBJECT?"}
        </span>
      </div>

      {/* The witness is in the box and you are looking at them — not reading their file. */}
      <div className="stand stand--witness stand--fixed">
        <div className="stand-figure">
          <Portrait id={testimony.witnessId} size="stage" />
          <span className="stand-oath" aria-hidden="true">
            SWORN
          </span>
        </div>

        <div>
          <p className="say-plate">
            <span className="say-name">{witness?.name}</span>
            <span className="say-role">{witness?.role}</span>
          </p>

          <blockquote
            className={`statement ${found ? "statement--broken" : ""} ${missed ? "statement--stood" : ""}`}
          >
            <p>"{stmt.text}"</p>
            {pressed && stmt.pressResponse && (
              <p className="press">
                <span className="press-tag">PRESSED</span>"{stmt.pressResponse}"
              </p>
            )}
          </blockquote>

          {/* Where you are in the sworn account, as ticks rather than a sentence — a juror
              should see at a glance which lines they worked and which got past them. */}
          <ol className="ticks" aria-hidden="true">
            {Array.from({ length: total }, (_, i) => (
              <li
                key={i}
                className={`tick ${i === index ? "tick--here" : ""} ${i < index ? "tick--past" : ""}`}
              />
            ))}
          </ol>
        </div>
      </div>

      {found && <p className="verdict-line verdict-line--hit">Contradiction on the record.</p>}
      {missed && !found && (
        <p className="verdict-line verdict-line--miss">
          The line stands. You said nothing in time.
        </p>
      )}
      {miss && !found && !missed && <p className="verdict-line verdict-line--miss">{miss}</p>}

      <div className="actions">
        <button
          type="button"
          className="btn"
          onClick={() => {
            setPressed(true);
            dispatch({ type: "PRESS_STATEMENT", testimonyId: scene.testimonyId });
          }}
          disabled={!stmt.pressResponse || pressed || !live}
        >
          Press
        </button>

        <button
          type="button"
          className="btn btn--object"
          onClick={() => setBoardOpen((o) => !o)}
          disabled={board.length === 0 || !live}
        >
          {found ? "Contradicted" : "Objection"}
          <kbd className="btn-key" aria-hidden="true">
            O
          </kbd>
        </button>

        {scene.allowBiasFlag && (
          <button
            type="button"
            className="btn btn--flag"
            aria-pressed={flagged}
            onClick={() => dispatch({ type: "FLAG_BIAS", statementId: stmt.id, flagged: !flagged })}
          >
            {flagged ? "Bias flagged" : "Flag bias"}
          </button>
        )}
      </div>

      {/* The freeze-frame. Presenting is the accusatory act, so the documents come up OVER the
          courtroom — the room stops, the clock stops, and the player holds one document
          against the line. Portalled to the body: the stage clips its own descendants (it is
          an overflow-hidden scroll layer) and this has to cover the whole room, dock included. */}
      {boardOpen &&
        createPortal(
          <div
            className="board-scrim board-scrim--freeze"
            role="dialog"
            aria-modal="true"
            aria-label="Choose a document to present"
            onClick={() => setBoardOpen(false)}
          >
            <div className="board" onClick={(e) => e.stopPropagation()}>
              <p className="board-head">
                <span className="board-objection">OBJECTION</span>
                Which document contradicts this line?
              </p>
              <blockquote className="board-quote">"{stmt.text}"</blockquote>
              <div className="exhibit-grid">
                {board.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="exhibit exhibit--illustrated"
                    onClick={() => present(item.id)}
                  >
                    <span className="exhibit-thumb" aria-hidden="true">
                      <ExhibitArt item={item} />
                    </span>
                    <span className="exhibit-name">{item.name}</span>
                    <span className="exhibit-summary">{item.summary}</span>
                  </button>
                ))}
              </div>
              <button type="button" className="btn btn--ghost" onClick={() => setBoardOpen(false)}>
                Withdraw
              </button>
            </div>
          </div>,
          document.body,
        )}

      {/* The ready-beat (§1.3). Testimony does not go live until the player says so, so the
          first line is as fair as every other. Portalled over the room like the freeze-frame. */}
      {!armed &&
        createPortal(
          <div className="board-scrim board-scrim--sworn" role="dialog" aria-modal="true" aria-label="Begin cross-examination">
            <div className="sworn-gate">
              <p className="sworn-oath">THE WITNESS IS SWORN</p>
              <p className="sworn-copy">
                {untimed
                  ? "Testimony will play without a clock. Object whenever a line contradicts what you hold."
                  : "Each line has an objection window. Once it closes, the line stands. Take your time — the clock does not start until you begin."}
              </p>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  setArmed(true);
                  logEvent("objection.armed", { timingMode: untimed ? "untimed" : "timed" }, scene.id);
                }}
              >
                Begin cross-examination
              </button>
            </div>
          </div>,
          document.body,
        )}

      <nav className="actions actions--sticky">
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => dispatch({ type: "PREV_STATEMENT", testimonyId: scene.testimonyId })}
          disabled={index === 0}
        >
          Back
        </button>

        {isLast ? (
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => dispatch({ type: "ADVANCE_SCENE" })}
          >
            Finish with this witness
          </button>
        ) : (
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => dispatch({ type: "NEXT_STATEMENT", testimonyId: scene.testimonyId })}
          >
            {live ? "Let it stand" : "Next line"}
          </button>
        )}
        <span className="counter">
          {state.contradictionsFound.length} contradictions on the record
        </span>
      </nav>
    </section>
  );
}
