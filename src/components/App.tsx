import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { CaseFile } from "../types/case";
import { GameProvider } from "../store/GameContext";
import { Credits } from "./Credits";
import { HowToPlay } from "./HowToPlay";
import { OpeningCutscene } from "./OpeningCutscene";
import { Shell } from "./Shell";
import { TitleScreen } from "./TitleScreen";

/**
 * The app around the trial. The scene machine (docs/BUILD_GUIDE.md) routes the *case* in
 * memory; the title, credits, and briefing screens are system-level chrome that sits outside
 * any case — one step darker than the in-fiction UI, per the bible's menu rule (§8.6) — so
 * they live here in app state rather than as scenes in the content. The reducer is untouched.
 */
type Screen = "title" | "intro" | "playing" | "credits" | "howto";

/** Lets any component inside a run (the top bar, the debrief) return to the menu without
 *  threading a callback through every scene. */
const ShellNavContext = createContext<{ returnToMenu: () => void } | null>(null);

export function useShellNav(): { returnToMenu: () => void } {
  const ctx = useContext(ShellNavContext);
  if (!ctx) throw new Error("useShellNav must be used inside a running trial.");
  return ctx;
}

export function App({ caseFile }: { caseFile: CaseFile }) {
  const [screen, setScreen] = useState<Screen>("title");
  // Bumped whenever we leave a run, so the next "Begin" remounts GameProvider on fresh state.
  const [runKey, setRunKey] = useState(0);

  const returnToMenu = useCallback(() => {
    setScreen("title");
    setRunKey((k) => k + 1);
  }, []);

  const nav = useMemo(() => ({ returnToMenu }), [returnToMenu]);

  if (screen === "playing") {
    return (
      <ShellNavContext.Provider value={nav}>
        <GameProvider key={runKey} caseFile={caseFile}>
          <Shell />
        </GameProvider>
      </ShellNavContext.Provider>
    );
  }

  if (screen === "intro") return <OpeningCutscene onEnter={() => setScreen("playing")} />;
  if (screen === "credits") return <Credits onBack={() => setScreen("title")} />;
  if (screen === "howto") return <HowToPlay onBack={() => setScreen("title")} />;

  return (
    <TitleScreen
      caseFile={caseFile}
      onBegin={() => setScreen("intro")}
      onHowTo={() => setScreen("howto")}
      onCredits={() => setScreen("credits")}
    />
  );
}
