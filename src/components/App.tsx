import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { CaseFile } from "../types/case";
import { GameProvider } from "../store/GameContext";
import { clearSession, getSession, logEvent } from "../telemetry/telemetry";
import { Atmosphere } from "./art/Atmosphere";
import { Credits } from "./Credits";
import { HowToPlay } from "./HowToPlay";
import { Onboarding } from "./onboarding/Onboarding";
import { Shell } from "./Shell";
import { StaticControl } from "./StaticControl";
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
// `onboarding` (§1.2) sits BEFORE everything: consent + covariates + condition assignment must
// happen before any data is collected. Once a consented session exists we skip straight to the
// title, so a reload mid-study doesn't re-consent the participant.
type Screen = "onboarding" | "title" | "playing" | "credits" | "howto";

/** Lets any component inside a run (the top bar, the debrief) return to the menu without
 *  threading a callback through every scene. */
const ShellNavContext = createContext<{ returnToMenu: () => void } | null>(null);

export function useShellNav(): { returnToMenu: () => void } {
  const ctx = useContext(ShellNavContext);
  if (!ctx) throw new Error("useShellNav must be used inside a running trial.");
  return ctx;
}

export function App({ caseFile }: { caseFile: CaseFile }) {
  const consented = Boolean(getSession()?.meta.consentAt);
  const [screen, setScreen] = useState<Screen>(consented ? "title" : "onboarding");
  // Bumped whenever we leave a run, so the next "Begin" remounts GameProvider on fresh state.
  const [runKey, setRunKey] = useState(0);

  const returnToMenu = useCallback(() => {
    setScreen("title");
    setRunKey((k) => k + 1);
  }, []);

  const nav = useMemo(() => ({ returnToMenu }), [returnToMenu]);

  // The static-control arm (§2.2) reads the same case facts and the same reasonable-doubt
  // instruction as a non-interactive vignette. It isolates *interactivity* from *content* —
  // without it, any effect is attributable to "we told them the rule", not to the game.
  const condition = getSession()?.meta.condition ?? "game";

  // The screen is chosen first and the atmosphere is wrapped around it, so the halftone,
  // grain, and letterbox are one continuous layer across every screen boundary — the texture
  // must not blink out when the player leaves the title for the trial.
  const content = () => {
    if (screen === "onboarding") {
      return <Onboarding onDone={() => setScreen("title")} />;
    }

    if (screen === "playing") {
      if (condition === "static_control") {
        return (
          <ShellNavContext.Provider value={nav}>
            <StaticControl caseFile={caseFile} onDone={returnToMenu} />
          </ShellNavContext.Provider>
        );
      }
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
          logEvent("run.begin", { condition });
          setScreen("playing");
        }}
        onHowTo={() => setScreen("howto")}
        onCredits={() => setScreen("credits")}
        onNewSession={
          consented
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

  return (
    <>
      {content()}
      <Atmosphere />
    </>
  );
}
