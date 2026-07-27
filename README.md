# Jury.exe

A 2D, single-player, UI-driven courtroom narrative game. You play a juror-in-training:
review evidence, cross-examine witnesses, catch contradictions, manage the jury's
confidence, and reach a verdict supported by evidence rather than emotion.

**Stack:** React 19 + TypeScript + Vite → static site on GitHub Pages.
Optional Cloudflare Worker (`/worker`) proxies the Gemini API for the AI deliberation
feature, so the API key stays server-side and never ships in the browser bundle.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run check      # typecheck (tsc --noEmit)
npm run build      # typecheck + production build to dist/
npm run preview    # serve the production build locally
```

Set `VITE_STUDY_MODE=false` to skip the initial consent/survey flow. Study mode defaults
to on when the variable is unset.

## Documentation

Read these in order. The **data model is the contract** — once it's frozen, the
writer and the programmers can work in parallel.

| Doc | What it covers |
|-----|----------------|
| [docs/BUILD_GUIDE.md](docs/BUILD_GUIDE.md) | Architecture, folder structure, and the step-by-step build phases (the "how") |
| [docs/DATA_MODEL.md](docs/DATA_MODEL.md) | TypeScript types for case content + runtime state — the contract between writer and code |
| [docs/TIMELINE.md](docs/TIMELINE.md) | Build order, dependencies, per-role assignments, milestones |
| [docs/AI_DELIBERATION.md](docs/AI_DELIBERATION.md) | Cloudflare Worker + Gemini API for the AI deliberation feature |

## Team

- **Programmer A** — engine: state store, scene machine, present-evidence mechanic, AI worker
- **Programmer B** — UI: evidence board, testimony viewer, dashboard, audio manager, deploy
- **Game Designer / Writer** — the case: content authored against the data model, cross-exam trees, confidence tuning
- **Sound / Music** — courtroom ambience, stingers (correct / wrong / objection), UI SFX, themes
