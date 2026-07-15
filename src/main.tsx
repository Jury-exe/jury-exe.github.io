import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./components/App";
import { brooksCase } from "./content/cases/brooks";
import { assertValidCase } from "./content/validateCase";
import "./styles.css";

// A dangling content id is a silent no-op at runtime. Fail loudly in dev instead.
if (import.meta.env.DEV) assertValidCase(brooksCase);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App caseFile={brooksCase} />
  </StrictMode>,
);
