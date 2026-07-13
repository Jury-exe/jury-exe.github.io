# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install
npm run dev        # vite dev server, http://localhost:5173 (bound to 0.0.0.0)
npm run check      # tsc --noEmit — the only gate that exists; must pass before every push
npm run build      # tsc --noEmit && vite build → dist/
npm run preview    # serve the production build
```

There is **no test runner and no linter installed**. `npm test` and `npm run lint` do not
exist — don't suggest or invoke them. If tests become warranted, the docs call for unit
tests around the reducer (`PRESENT_EVIDENCE`) and scoring; adding a runner (e.g. Vitest) is
a deliberate new dependency, not an assumed one.

## Project state: scaffold, not implementation

This is a **greenfield scaffold**. Read the `src/` tree before assuming anything exists.

What actually exists: `src/main.tsx` (where `App()` returns `null`), an empty
`src/styles.css`, `src/env.d.ts`, and `src/lib/workerClient.ts`.

What does **not** exist yet, despite being described in detail in `docs/`:
`src/types/`, `src/store/`, `src/engine/`, `src/components/`, `src/content/`, `src/audio/`,
the `worker/` directory, and `.github/workflows/deploy.yml`.

The `docs/` are a **plan**, not a description of code on disk. Treat every path they mention
as a target to create, not a file to import. (`README.md` and `docs/` are also still
untracked in git.)

## The docs are the source of truth for design

Do not re-derive or duplicate these — read them:

| Doc | What it covers |
|-----|----------------|
| `docs/DATA_MODEL.md` | The **contract**: `CaseFile`/`Effect`/`Scene`/`GameState` types. Freeze first; everything depends on it. |
| `docs/BUILD_GUIDE.md` | Architecture, target folder layout, phased build order, Pages deploy workflow. |
| `docs/TIMELINE.md` | Dependency graph and per-role parallel tracks. |
| `docs/AI_DELIBERATION.md` | Cloudflare Worker + Anthropic API for the optional AI deliberation. |

## Architecture invariants

The game is a **data-driven state machine** — no physics, no simulation. Three pieces:
case content (data) → engine (reducer) → UI (React). These rules are what the design
depends on; violating one is a design regression, not a style nit:

- **The reducer is the only thing that mutates state.** A component changing game state
  directly must be refactored to dispatch an action.
- **Content is declarative and emits `Effect[]`; it never mutates.** New verbs mean a new
  `Effect` kind in the union, applied in one place.
- **Scene transitions live in data** (`scene.next` / an Effect's `goToScene`), never
  hard-coded in components.
- **Routing is in memory, never in the URL.** GitHub Pages is static and has no SPA
  fallback — an in-memory scene machine is what keeps that from mattering.
- **Assets are referenced by key** through a manifest, never by file path, so code and
  content land before final art/audio.
- **Content IDs are permanent.** `snake_case`, type-prefixed (`ev_`, `stmt_`, `wit_`,
  `scene_`). Renaming one breaks every reference; a planned `validateCase.ts` is meant to
  catch dangling IDs at load time.

State management is intended to be `useReducer` + Context (it *is* a state machine, and
zero-dependency). Don't reach for Zustand/XState without cause.

## The AI boundary (two hard rules)

The Anthropic API key **must never reach the browser bundle** — a static front end is
readable by anyone. The key lives only as a Cloudflare Worker secret; the browser talks to
the Worker, and the Worker talks to Anthropic. `src/lib/workerClient.ts` and the `/worker`
dev proxy in `vite.config.js` exist for exactly this. `VITE_WORKER_URL` (a public URL) is
the only AI-related value the front end gets.

**Never send the `truth` answer key to the Worker** — only a compact snapshot of what the
player actually observed. Leaking it into the deliberation prompt would let the AI spoil
the case.

AI deliberation is **additive and optional**. `DeliberationScene` ships with a `'scripted'`
mode and the game must stay fully playable without the API; a failed call falls back to
`scriptedLines` rather than blocking a playthrough.

## Deployment

The repo is named `jury-exe.github.io`, so it serves from the **root** and Vite's default
`base: '/'` is correct — do not set a `base`. Deploy is via GitHub Actions to Pages
(workflow not yet created; the YAML is in `docs/BUILD_GUIDE.md`).

## Conventions

TypeScript is already `strict` — keep it.
