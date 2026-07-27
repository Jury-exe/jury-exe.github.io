import { useGame } from "../store/GameContext";
import { StageFocusProvider } from "../store/StageFocus";
import { InvestigationDesk } from "./InvestigationDesk";

/**
 * The frame the whole trial happens inside: one viewport, no page scroll. The old scene router is
 * gone; the run now mounts a single Papers-Please-style investigation desk over the reusable case
 * record and 3D courtroom.
 */
export function Shell() {
  return (
    <StageFocusProvider>
      <ShellBody />
    </StageFocusProvider>
  );
}

function ShellBody() {
  const { state } = useGame();

  return (
    <div className="shell">
      <main className="stage" data-mode="workspace">
        <InvestigationDesk />
        {/* Cross-fade through a held frame on every scene change (§9.12). */}
        <div className="scene-veil" key={state.currentSceneId} aria-hidden="true" />
      </main>
    </div>
  );
}
