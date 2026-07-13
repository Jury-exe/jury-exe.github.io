import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { SceneRouter } from "./components/SceneRouter";
import { mvpCase } from "./content/cases/mvp";
import { assertValidCase } from "./content/validateCase";
import { GameProvider } from "./store/GameContext";
import "./styles.css";

// A dangling content id is a silent no-op at runtime. Fail loudly in dev instead.
if (import.meta.env.DEV) assertValidCase(mvpCase);

function App() {
  return (
    <GameProvider caseFile={mvpCase}>
      <main className="app">
        <header className="app-header">
          <h1>{mvpCase.title}</h1>
          <p className="synopsis">{mvpCase.synopsis}</p>
        </header>
        <SceneRouter />
      </main>
    </GameProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
