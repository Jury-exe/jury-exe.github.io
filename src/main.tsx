import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Shell } from "./components/Shell";
import { brooksCase } from "./content/cases/brooks";
import { assertValidCase } from "./content/validateCase";
import { GameProvider } from "./store/GameContext";
import "./styles.css";

// A dangling content id is a silent no-op at runtime. Fail loudly in dev instead.
if (import.meta.env.DEV) assertValidCase(brooksCase);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <GameProvider caseFile={brooksCase}>
      <Shell />
    </GameProvider>
  </StrictMode>,
);
