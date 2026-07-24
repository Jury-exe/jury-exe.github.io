import { useMemo } from "react";
import { useGame } from "../../store/GameContext";
import { discoveredEvidence } from "../../store/selectors";
import type { BoardLead, CaseBoardScene } from "../../types/case";
import { ExhibitArt } from "../art/ExhibitArt";

/**
 * The investigation hub — the corkboard the juror keeps between court sessions.
 *
 * This is the structural break from the linear scene chain. Instead of being marched from
 * scene to scene, the player stands in front of everything they have and chooses what to
 * pursue with a limited number of sessions. The leads they DON'T take are as much a result as
 * the ones they do, and the debrief reads `leadsTaken` back to them at the end.
 *
 * Routing stays in data, as everywhere else in the game: taking a lead jumps to the lead's
 * `sceneId`, and that scene's chain ends with a `next` the author points back at this board.
 * Nothing here hard-codes a transition.
 *
 * The string between pins is not decoration — an edge is drawn only between two exhibits that
 * a SPENT lead connected, so the web physically grows as the player works, and a board with
 * few strings on it is a visible statement about how much they left alone.
 */
export function CaseBoard({ scene }: { scene: CaseBoardScene }) {
  const { state, caseFile, dispatch } = useGame();

  const board = discoveredEvidence(state, caseFile);
  const taken = state.leadsTaken;

  // Triage (§3.2). `sessions` is the budget for *optional* threads only — required leads are
  // always available and free, so a player can never spend themselves into a soft-lock, but the
  // optional leads they don't chase are genuinely gone and the debrief names them. This is what
  // turns the board from a forced checklist into a real choice about what NOT to look at.
  const spentOptional = scene.leads.filter((l) => !l.required && taken.includes(l.id)).length;
  const remaining = Math.max(0, scene.sessions - spentOptional);

  const flagOk = (l: BoardLead) => !l.requiresFlag || state.flags[l.requiresFlag];
  const available = scene.leads.filter(
    (l) => !taken.includes(l.id) && flagOk(l) && (l.required || remaining > 0),
  );
  const outstandingRequired = scene.leads.filter((l) => l.required && !taken.includes(l.id) && flagOk(l));

  // The board releases the player when the optional budget is spent, but never while a required
  // lead is still on it — a required thread is one the trial cannot proceed without.
  const canLeave = remaining === 0 && outstandingRequired.length === 0;

  // Pin positions are derived from the exhibit id rather than random, so a given case always
  // lays out identically — a board that reshuffled every visit would be unreadable as a place.
  const pins = useMemo(
    () =>
      board.map((item, i) => {
        const seed = hash(item.id);
        return {
          item,
          // Two staggered rows, jittered per-id so it reads as pinned by hand, not gridded.
          x: 8 + ((i % 4) * 23) + (seed % 7),
          y: 12 + Math.floor(i / 4) * 34 + (seed % 9),
          tilt: ((seed % 9) - 4) * 0.9,
        };
      }),
    [board],
  );

  // Only spent leads contribute string, and only between exhibits actually on the board.
  const strings = useMemo(() => {
    const at = new Map(pins.map((p) => [p.item.id, p]));
    const edges: { x1: number; y1: number; x2: number; y2: number }[] = [];
    for (const lead of scene.leads) {
      if (!taken.includes(lead.id) || !lead.connects) continue;
      for (let i = 0; i < lead.connects.length - 1; i++) {
        const a = at.get(lead.connects[i]);
        const b = at.get(lead.connects[i + 1]);
        if (a && b) edges.push({ x1: a.x + 7, y1: a.y + 9, x2: b.x + 7, y2: b.y + 9 });
      }
    }
    return edges;
  }, [pins, scene.leads, taken]);

  return (
    <section className="scene scene--board">
      <header className="scene-head">
        <h2>{scene.title}</h2>
        <p className="scene-phase">
          {outstandingRequired.length > 0 ? (
            <>Two threads the trial cannot skip are still open.</>
          ) : remaining > 0 ? (
            <>
              <strong>{remaining}</strong> {remaining === 1 ? "session" : "sessions"} left to chase
              — the rest you will not get to
            </>
          ) : (
            "Court resumes. What you did not chase, you do not get."
          )}
        </p>
      </header>

      <div className="board-wall">
        {/* The string layer sits under the pins, in the same 0-100 coordinate space. */}
        <svg className="board-string" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {strings.map((e, i) => (
            <line key={i} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} />
          ))}
        </svg>

        {pins.map((p) => (
          <article
            key={p.item.id}
            className="pin"
            style={{ left: `${p.x}%`, top: `${p.y}%`, "--tilt": `${p.tilt}deg` } as React.CSSProperties}
          >
            <span className="pin-tack" aria-hidden="true" />
            <span className="pin-art" aria-hidden="true">
              <ExhibitArt item={p.item} />
            </span>
            <p className="pin-name">{p.item.name}</p>
          </article>
        ))}

        {pins.length === 0 && (
          <p className="board-empty">Nothing pinned yet. The board fills as the trial does.</p>
        )}
      </div>

      <p className="prompt">{scene.prompt}</p>

      {available.length > 0 && (
        <ul className="leads">
          {available.map((lead) => (
            <li key={lead.id}>
              <LeadCard lead={lead} onTake={() => dispatch({ type: "TAKE_LEAD", leadId: lead.id, sceneId: lead.sceneId })} />
            </li>
          ))}
        </ul>
      )}

      {/* Spent leads stay visible, struck through — the board is a record of what you chose. */}
      {scene.leads.some((l) => taken.includes(l.id)) && (
        <ul className="leads leads--spent">
          {scene.leads
            .filter((l) => taken.includes(l.id))
            .map((lead) => (
              <li key={lead.id}>
                <p className="lead-done">
                  <span className="lead-done-mark" aria-hidden="true">
                    ✓
                  </span>
                  {lead.label}
                </p>
              </li>
            ))}
        </ul>
      )}

      <nav className="actions actions--sticky">
        {outstandingRequired.length > 0 && remaining === 0 && (
          <p className="verdict-line verdict-line--miss">
            You cannot go back in without {outstandingRequired.map((l) => l.label).join(", ")}.
          </p>
        )}
        <button
          type="button"
          className="btn btn--primary"
          disabled={!canLeave}
          onClick={() => dispatch({ type: "ADVANCE_SCENE" })}
        >
          Return to court
        </button>
      </nav>
    </section>
  );
}

function LeadCard({ lead, onTake }: { lead: BoardLead; onTake: () => void }) {
  return (
    <button type="button" className="lead" onClick={onTake}>
      <span className="lead-label">
        {lead.label}
        {lead.required && <span className="lead-req">REQUIRED</span>}
      </span>
      <span className="lead-note">{lead.note}</span>
    </button>
  );
}

/** Stable small hash, so a pin's jitter is a function of its id and never of render order. */
function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}
