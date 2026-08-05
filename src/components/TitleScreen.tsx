import { useMemo } from "react";
import type { CaseFile } from "../types/case";
import { SceneStage3D } from "./art/SceneStage3D";
import { placeCourtroom } from "./art/seating";

/**
 * The title screen. The courtroom illustration carries the mood (composed uncertainty, §1.2);
 * the wordmark sits in the illustration's reserved upper negative space (§2.6). Menu buttons
 * use the same three-tier vocabulary as the in-game UI (§8.5, §8.6) — a filled primary for the
 * one action that matters, outlined and text tiers for the rest — never a bespoke "menu skin".
 */
export function TitleScreen({
  caseFile,
  onBegin,
  onHowTo,
  onCredits,
  onNewSession,
}: {
  caseFile: CaseFile;
  onBegin: () => void;
  onHowTo: () => void;
  onCredits: () => void;
  /** Present only once a consented session exists — clears it and returns to onboarding, the one
   *  sanctioned way back to the consent form and demographics survey. */
  onNewSession?: () => void;
}) {
  const people = useMemo(() => placeCourtroom(caseFile, null), [caseFile]);

  return (
    <main className="title fade-in">
      {/* The room fills the viewport and bleeds off every edge. The menu is IN the room, not
          stacked underneath a picture of one. */}
      <div className="title-art title-art--3d">
        <SceneStage3D kind="courtroom" sceneId="title_courtroom" people={people} activeSpeakerId={null} />
      </div>
      <div className="title-scrim" aria-hidden="true" />

      <div className="title-content">
        <div className="wordmark">
          <p className="wordmark-kicker">The People rest. You do not.</p>
          <h1>JURY.EXE</h1>
          <p className="wordmark-sub">Commonwealth v. Brooks</p>
        </div>

        <nav className="menu" aria-label="Main menu">
          <button type="button" className="btn btn--primary menu-btn" onClick={onBegin}>
            Take your seat
          </button>
          <button type="button" className="btn menu-btn" onClick={onHowTo}>
            How the trial works
          </button>
          <button type="button" className="btn btn--ghost menu-btn" onClick={onCredits}>
            Credits
          </button>
          {onNewSession && (
            <button type="button" className="btn btn--ghost menu-btn menu-btn--minor" onClick={onNewSession}>
              Start a new session (re-do consent &amp; survey)
            </button>
          )}
        </nav>

        <p className="title-foot">
          You are Juror 6. No one in this room saw the crime — the charge is{" "}
          {caseFile.charge.toLowerCase()}, and the only question is whether the state proved it.
        </p>
      </div>
    </main>
  );
}
