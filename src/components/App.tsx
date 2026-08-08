import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { CaseFile } from "../types/case";
import { STUDY_MODE } from "../config";
import { GameProvider } from "../store/GameContext";
import { clearSession, getSession, logEvent } from "../telemetry/telemetry";
import { Credits } from "./Credits";
import { HowToPlay } from "./HowToPlay";
import { Onboarding } from "./onboarding/Onboarding";
import { Shell } from "./Shell";
import { TitleScreen } from "./TitleScreen";

/**
 * The app around the trial. The scene machine (docs/BUILD_GUIDE.md) routes the *case* in
 * memory; the title, credits, and briefing screens are system-level chrome that sits outside
 * any case — one step darker than the in-fiction UI, per the bible's menu rule (§8.6) — so
 * they live here in app state rather than as scenes in the content. The reducer is untouched.
 */
// There is no separate "intro" screen. The cold open is the case's own first scene
// (`scene_cut_open` in brooks.ts), so Begin goes straight into the run — the standalone
// OpeningCutscene said the same thing a second time over a different backdrop.
//
// `onboarding` (§4.3) sits BEFORE everything: the baseline covariates must be collected before
// the run they are covariates for. Once a session exists we skip straight to the title, so a
// reload mid-study doesn't re-ask the participant.
//
// There is only one arm now: everybody plays the game. The old content-matched static control
// (§2.2) — the same case rendered as a plain read-through with a verdict box — is gone.
type Screen = "onboarding" | "title" | "playing" | "credits" | "howto";

/** Lets any component inside a run (such as the debrief) return to the menu without
 *  threading a callback through every scene. */
const ShellNavContext = createContext<{ returnToMenu: () => void } | null>(null);

export function useShellNav(): { returnToMenu: () => void } {
  const ctx = useContext(ShellNavContext);
  if (!ctx) throw new Error("useShellNav must be used inside a running trial.");
  return ctx;
}

export function App({ caseFile }: { caseFile: CaseFile }) {
  const onboarded = Boolean(getSession());
  const [screen, setScreen] = useState<Screen>(STUDY_MODE && !onboarded ? "onboarding" : "title");
  // Bumped whenever we leave a run, so the next "Begin" remounts GameProvider on fresh state.
  const [runKey, setRunKey] = useState(0);

  const returnToMenu = useCallback(() => {
    setScreen("title");
    setRunKey((k) => k + 1);
  }, []);

  const nav = useMemo(() => ({ returnToMenu }), [returnToMenu]);

  const content = () => {
    if (screen === "onboarding") {
      return <Onboarding onDone={() => setScreen("title")} />;
    }

    if (screen === "playing") {
      return (
        <ShellNavContext.Provider value={nav}>
          <GameProvider key={runKey} caseFile={caseFile}>
            <Shell />
          </GameProvider>
        </ShellNavContext.Provider>
      );
    }

    if (screen === "credits") return <Credits onBack={() => setScreen("title")} />;
    if (screen === "howto") return <HowToPlay onBack={() => setScreen("title")} />;

    return (
      <TitleScreen
        caseFile={caseFile}
        onBegin={() => {
          logEvent("run.begin");
          setScreen("playing");
        }}
        onHowTo={() => setScreen("howto")}
        onCredits={() => setScreen("credits")}
        onNewSession={
          STUDY_MODE && onboarded
            ? () => {
                clearSession();
                setRunKey((k) => k + 1);
                setScreen("onboarding");
              }
            : undefined
        }
      />
    );
  };

  return content();
}
