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

## Project state: implemented and playable

This is **no longer a scaffold** — the whole game is on disk and plays end to end. `src/types/`,
`src/store/`, `src/engine/`, `src/components/`, and `src/content/` all exist and are populated.
Read the `src/` tree before assuming otherwise.

The one full case is `src/content/cases/brooks.ts` (~2.4k lines, 58 scenes) — treat it as
content, not code, and preserve authored dialogue when restructuring.

Still absent: `src/audio/` and `.github/workflows/deploy.yml`.

## The docs are a plan, and parts of them are now stale

`docs/` describes the original build plan. It is still the best statement of *intent*, but it
predates the noir overhaul and no longer matches the code in two places:

- **`GameState` has grown past `docs/DATA_MODEL.md` §2.** See the comment block in
  `src/types/state.ts` listing the fields the doc has no home for (`leadsTaken`,
  `missedStatements`, `statementIndex`, `choices`, …). The type is the contract; the doc trails it.
- **Two scene types are newer than the docs**: `cutscene` and `case_board`.

## The visual system is noir, and it supersedes the Art Bible

`src/styles.css` v2.0 is a **noir graphic novel** system: near-black warm ground, a single
amber key light (`--key`), bone linework, halftone + film grain + vignette over everything.

Older components still carry `§`-numbered comments citing the previous flat-vector Art Bible
("editorial illustration on warm paper", lowest-clutter mandate, no cast shadows). **Those
citations are historical.** Where a §-rule contradicts the noir system, the noir system wins —
but read the rule before overriding it, because several encode real design intent that was
deliberately kept (no figure is ever verdict-coded by color or rendering; semantic color is
reserved for the player's own actions; the accused is drawn as unfilled negative space).

Two structural facts worth knowing before editing style:

- **All color resolves through the `:root` custom properties.** The token *names* were kept
  through the noir flip specifically so the whole app re-skins from one block. `--paper` means
  "the ground" and `--ink` means "the mark on it" — in noir the ground is dark and the mark is
  light, but their roles are unchanged. Don't hardcode hexes at call sites.
- **`components/art/Atmosphere.tsx` is mounted once at the App root** and owns the halftone,
  grain, key light, and letterbox bars. The letterbox is driven by `body[data-cinema="on"]`;
  anything that sets it must clear it on unmount.

## Reference docs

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
