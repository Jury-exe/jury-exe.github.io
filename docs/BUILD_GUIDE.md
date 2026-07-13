# Build Guide

How to build Jury.exe, in the order that keeps everyone unblocked. Read
[DATA_MODEL.md](DATA_MODEL.md) first — the types it defines are referenced throughout.

---

## Architecture at a glance

Jury.exe is a **state machine driven by data**. There is no physics, no timing, no
simulation — just the player acting on evidence through UI. That shape makes the whole
app fall out of three pieces:

```
   CASE CONTENT (data)                ENGINE (logic)              UI (React)
   ──────────────────                 ─────────────               ──────────
   CaseFile                           GameState                   SceneRouter
   ├─ scenes[]        ── loaded by ─▶ reducer(state, action)  ──▶ picks a component
   ├─ evidence[]                      applies Effect[]             by scene.type
   ├─ testimonies[]                   ▲                            │
   └─ truth (answer key)              │ dispatch(action)           ▼
                                      └──────────────────  CourtroomScene
                                                           EvidenceBoard
                                                           CrossExamination  ◀── the core loop
                                                           Deliberation
                                                           VerdictScreen
                                                           Dashboard
```

Data flow is one-directional:

1. A **component** dispatches an **action** (`PRESENT_EVIDENCE`, `RATE_CREDIBILITY`,
   `ADVANCE_SCENE`, …).
2. The **reducer** is the *only* place that changes state. It reads the case content to
   decide what an action means, produces `Effect[]`, and applies them.
3. React re-renders. The `SceneRouter` looks at `state.currentSceneId`, finds that scene
   in the case, and renders the component for its `type`.

Keep **all** routing in memory (the scene machine), not in the URL. A single-page app
with in-memory routing needs no server-side fallback — which matters because GitHub
Pages is static (see Deployment below).

### State management choice

Use **`useReducer` + React Context**. It's zero-dependency, it *is* a state machine, and
it keeps the "only the reducer mutates state" rule easy to enforce. Structure:

```
src/store/
  gameReducer.ts     // (state, action) => state   — pure, unit-testable
  actions.ts         // the Action union type
  effects.ts         // applyEffect(state, effect) => state
  GameContext.tsx    // Provider + useGame() hook
  selectors.ts       // derived reads (discovered evidence objects, final report, ...)
```

Alternatives, only if the team already knows them: **Zustand** (less boilerplate) or
**XState** (formal statecharts — powerful but a learning cost). Don't add either just to
have it; `useReducer` is enough for one case.

---

## Folder structure

```
src/
  main.tsx                 // entry (exists)
  App.tsx                  // mounts GameProvider + SceneRouter
  styles.css               // global styles / theme tokens (exists, empty)

  types/
    case.ts                // authored-content types (DATA_MODEL §1)
    state.ts               // runtime types (DATA_MODEL §2)

  content/
    cases/mvp.ts           // the MVP case (written by the designer)
    assets.ts              // asset-key -> file manifest (art + audio)
    validateCase.ts        // dev-time content checks (dangling IDs, etc.)

  store/                   // (see above)

  engine/
    sceneMachine.ts        // getScene(), canAdvance(), nextSceneId()
    scoring.ts             // buildFinalReport(state, truth)

  components/
    SceneRouter.tsx
    scenes/
      CourtroomScene.tsx
      EvidenceReviewScene.tsx
      CrossExamination.tsx // the core loop lives here
      Deliberation.tsx
      VerdictScreen.tsx
      Dashboard.tsx
    panels/
      EvidenceBoard.tsx    // overlay: browse discovered evidence
      NotesPanel.tsx
      ConfidenceMeters.tsx
      WitnessProfile.tsx
    ui/                    // Button, Dialog, Portrait, Meter, Modal, ...

  audio/
    AudioManager.ts        // load/play/stop; wraps Howler or HTMLAudioElement

  lib/
    workerClient.ts        // (exists) calls the Cloudflare Worker
```

---

## Build phases

Phases are ordered by dependency. Each ends with something runnable. Roles are the ones
in the GDD; see [TIMELINE.md](TIMELINE.md) for who does what in parallel.

### Phase 0 — Foundations & de-risking (do these first, together)

The single most important early move: **get a trivial build onto GitHub Pages on day one.**
Deployment surprises are cheap to fix on an empty app and expensive to fix the week you
ship.

1. **Deploy a "hello world."** Replace the empty `App()` with a placeholder screen, then
   set up the GitHub Actions Pages workflow (below) and confirm the live URL works.
2. **Write the types.** `src/types/case.ts` and `src/types/state.ts`, verbatim from
   DATA_MODEL. This unblocks the writer immediately.
3. **Stand up the store skeleton.** `GameContext`, an initial `GameState`, a reducer that
   handles just `ADVANCE_SCENE`, and `applyEffect` for `goToScene` + `addNote`.
4. **Build the SceneRouter** with a stub component per scene type (each just renders its
   `type` and a "Next" button). Now you can click through a fake case end-to-end.

Exit criteria: the live site loads and you can walk a 3-stub-scene flow.

### Phase 1 — The core loop (vertical slice)

Prove the fun before building breadth. Build the **present-evidence contradiction
mechanic** against a tiny hand-written case (one witness, one testimony, ~3 statements,
2 evidence items).

1. **Evidence board panel** — open an overlay, list `discoveredEvidence`, click to read
   `detail`. Programmer B.
2. **Cross-examination scene** — show a testimony's statements one at a time, with
   **Press** and **Present Evidence** actions. Programmer A.
3. **The reducer's `PRESENT_EVIDENCE` case:**
   ```ts
   // pseudocode
   const stmt = currentStatement(state, caseFile);
   if (stmt.contradictedByEvidenceIds.includes(action.evidenceId)) {
     state = applyEffects(state, stmt.onContradiction);      // correct!
     state = record(state, 'contradictionsFound', stmt.id);
   } else {
     state = applyEffects(state, stmt.onWrongPresent ?? []); // penalty
     state = bump(state, 'metrics.wrongPresents');
   }
   ```
4. **Confidence meters** — render `state.confidence`; animate on change. Programmer B.
5. **Content validator** — `validateCase.ts` runs in dev and throws on dangling IDs
   (a `contradictedByEvidenceIds` that names no evidence, a `next` that names no scene,
   etc.). This is what makes it safe for the writer to author fast.

Exit criteria: presenting the right evidence lowers a suspect's confidence and unlocks a
note; wrong evidence costs you. **This is the game** — everything else is scaffolding
around it.

### Phase 2 — Breadth: all scene types + the full case

1. **Courtroom scene** — sequential dialogue with speaker portraits. Programmer B.
2. **Evidence review scene** — inspect items, add them to the board. Programmer B.
3. **Witness profiles + credibility rating** — a 0–100 slider per witness, stored in
   `credibilityRatings`. Programmer A wires the action; B builds the panel.
4. **Bias flagging** — a "flag bias" action inside cross-examination, checked against
   `biasFlagCorrect`. Programmer A.
5. **Notes panel** — auto-notes from Effects + a free-text field the player types into.
   Programmer B.
6. **The full MVP case** — the writer authors the complete `mvp.ts` against the schema:
   all scenes, evidence, testimonies, cross-exam trees, and the `truth` answer key. This
   runs in parallel with 1–5 because the types are frozen.
7. **Verdict + Dashboard + scoring** — `buildFinalReport(state, truth)` and the report
   UI (bias, credibility accuracy, missed evidence, contradictions found, wrong
   presents). Programmer A writes scoring; B builds the dashboard.

Exit criteria: a full playthrough of the real case, from opening to a scored dashboard.
**The game is shippable at the end of this phase, even without AI or audio.**

### Phase 3 — AI deliberation (optional, additive)

The game must be fully playable without this — `DeliberationScene` ships with a
`'scripted'` fallback. When ready, add the `'ai'` mode: the Cloudflare Worker calls the
Anthropic API and returns juror dialogue reacting to the player's actual run. Full spec
in [AI_DELIBERATION.md](AI_DELIBERATION.md). Programmer A (worker) + B (UI).

### Phase 4 — Audio, settings, polish, accessibility

1. **AudioManager** — preload by asset key; play SFX (correct/wrong/objection stingers,
   UI clicks) and looping music/ambience with volume control. Programmer B + Sound.
2. **Settings** — audio volume, text speed, fullscreen, font size; persist to
   `localStorage`. Programmer B.
3. **Main menu, synopsis, credits screens.**
4. **Save/resume** — serialize `GameState` to `localStorage`.
5. **Accessibility** — keyboard navigation (everything is click/keyboard per the GDD),
   focus states, sufficient contrast, `aria-label`s on evidence and controls.

### Phase 5 — Playtest, balance, ship

Playtest for the *tuning* values, not bugs: confidence deltas, whether contradictions are
findable, whether the dashboard feels fair. The writer owns the numbers; programmers fix
what playtesting surfaces. Then tag a release and confirm the Pages deploy.

---

## Deployment (GitHub Pages)

Because the repo is named `jury-exe.github.io`, it serves at the **root**
(`https://jury-exe.github.io/`), so Vite's default `base: '/'` is correct — no change
needed. (If you ever move to a normal project repo, set `base: '/repo-name/'` in
`vite.config.js`.)

Add `.github/workflows/deploy.yml`:

```yaml
name: Deploy to GitHub Pages
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: pages
  cancel-in-progress: true
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

Then in the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions.**
Every push to `main` builds and publishes.

> **Do not** commit the AI worker's API key. `VITE_WORKER_URL` (a public URL) is the only
> AI-related value the front end needs, and the key lives as a Cloudflare Worker secret.
> See AI_DELIBERATION.md.

---

## Conventions

- **TypeScript is already `strict`.** Keep it. `npm run check` must pass before every push.
- **Content is declarative; the reducer is the only mutator.** If a component is changing
  game state directly, refactor it to dispatch an action.
- **Reference assets by key**, resolved through `content/assets.ts`. Lets content and code
  land before final art/audio.
- **Write the reducer to be unit-testable** — it's a pure function. A handful of tests
  around `PRESENT_EVIDENCE` and scoring catches most regressions cheaply.
