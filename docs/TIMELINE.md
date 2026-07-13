# Timeline & Build Order

What to build, in what order, and who does it. The dependency ordering is the important
part — the week numbers are a scalable unit (compress to days for a jam, stretch for a
semester). The plan below assumes **~8 working weeks**; scale proportionally.

---

## The one rule that drives the whole schedule

**Freeze the data model in week 1.** Everything downstream depends on it:

- The **writer** can't author the case until the types exist.
- The **programmers** can't build the engine until they know the shape of a case.

So the types (`src/types/case.ts`, `src/types/state.ts` — see
[DATA_MODEL.md](DATA_MODEL.md)) are the first real deliverable, before any feature. Once
they're frozen, content authoring and engine work happen **in parallel** and only
re-sync at integration points.

---

## Dependency graph (what unblocks what)

```
                         ┌─────────────────────────┐
                         │ Pages deploy (day 1)     │  ← de-risk early
                         └─────────────────────────┘
                                    │
                    ┌───────────────┴───────────────┐
                    ▼                                ▼
        ┌───────────────────────┐        (unblocks the writer)
        │ DATA MODEL (types)     │──────────────────────┐
        └───────────────────────┘                       │
                    │                                    ▼
                    ▼                          ┌────────────────────┐
        ┌───────────────────────┐              │ CASE CONTENT       │
        │ Store + SceneRouter    │              │ (authored in       │
        └───────────────────────┘              │  parallel)         │
                    │                           └────────────────────┘
                    ▼                                    │
        ┌───────────────────────┐                        │
        │ CORE LOOP              │  ◀── prove the fun     │
        │ (present-evidence)     │                        │
        └───────────────────────┘                        │
                    │                                     │
                    ▼                                     │
        ┌───────────────────────┐                        │
        │ ALL SCENE TYPES +      │ ◀──── integrates ──────┘
        │ credibility/bias/notes │
        └───────────────────────┘
                    │
        ┌───────────┴───────────┐
        ▼                       ▼
┌───────────────┐      ┌───────────────────┐
│ Verdict +     │      │ AI DELIBERATION    │ (optional; scripted
│ Dashboard     │      │ (worker + Claude)  │  fallback ships first)
└───────────────┘      └───────────────────┘
        │
        ▼
┌───────────────────────────────┐
│ Audio + settings + polish + a11y│ ◀── audio assets produced in parallel from week 1
└───────────────────────────────┘
        │
        ▼
┌───────────────┐
│ Playtest+ship │
└───────────────┘
```

The two long parallel tracks — **case content** and **audio** — start in week 1 and run
alongside programming the whole way. That's what keeps a 4-person team busy without
stepping on each other.

---

## Week-by-week

### Week 1 — Foundations

| Role | Task |
|------|------|
| Prog A | Write `types/case.ts` + `types/state.ts`; store skeleton (`GameContext`, reducer with `ADVANCE_SCENE`) |
| Prog B | `App.tsx` + `SceneRouter` with a stub per scene type; **GitHub Actions Pages deploy live** |
| Writer | Case outline: the crime, suspects, the intended "truth", the beat sheet of scenes |
| Sound | Style refs; asset list (ambience loop, correct/wrong/objection stingers, UI clicks, 1–2 music themes); naming convention with Prog B |

Milestone: **live site walks a 3-stub-scene flow.**

### Week 2 — Core loop

| Role | Task |
|------|------|
| Prog A | Cross-examination scene + `PRESENT_EVIDENCE` / `PRESS` in the reducer; `applyEffect` for all effect kinds |
| Prog B | Evidence board panel + confidence meters |
| Writer | `validateCase.ts` needs met: author a tiny 1-witness test case; start the real evidence + testimony list |
| Sound | Produce the correct/wrong/objection stingers first (they're needed to make the core loop feel right) |

Milestone: **the core loop is fun** — right evidence contradicts, wrong evidence costs.

### Week 3 — Breadth (scenes)

| Role | Task |
|------|------|
| Prog A | Credibility rating + bias flagging actions; witness-profile data wiring |
| Prog B | Courtroom scene, evidence-review scene, notes panel, witness-profile panel |
| Writer | Author full scene flow, cross-exam trees for every witness |
| Sound | Ambience loop + first music theme; hand off assets to Prog B for the AudioManager slot |

### Week 4 — Full case integration

| Role | Task |
|------|------|
| Prog A | `scoring.ts` — `buildFinalReport(state, truth)` |
| Prog B | Dashboard UI + verdict screen |
| Writer | Finish `mvp.ts` including the `truth` answer key; first full playthrough for content bugs |
| Sound | Remaining SFX; music theme 2 (verdict/dashboard) |

Milestone: **full case is playable start-to-dashboard. Shippable without AI/audio.**

### Week 5 — AI deliberation (or buffer)

| Role | Task |
|------|------|
| Prog A | Cloudflare Worker + Anthropic API (see AI_DELIBERATION.md); deploy worker |
| Prog B | Deliberation UI; switch `DeliberationScene.mode` from `'scripted'` to `'ai'` |
| Writer | Deliberation prompt seed + scripted fallback lines; tune confidence deltas |
| Sound | Deliberation ambience; polish pass on existing SFX |

> If AI is out of scope, use this week as buffer/polish — the scripted deliberation is a
> complete experience on its own.

### Week 6 — Audio, settings, polish

| Role | Task |
|------|------|
| Prog A | Save/resume via `localStorage`; content-validator hardening |
| Prog B | AudioManager fully wired; settings screen (volume, text speed, fullscreen, font size); main menu / synopsis / credits |
| Writer | Copy pass on all UI text; synopsis + credits content |
| Sound | Final mix; volume balancing across SFX vs. music |

### Week 7 — Accessibility & QA

| Role | Task |
|------|------|
| Prog A + B | Keyboard nav, focus states, contrast, `aria-label`s; reducer unit tests around `PRESENT_EVIDENCE` and scoring; cross-browser check |
| Writer | Structured playtest sessions with outside players; log confusion points |
| Sound | Fixes from playtest audio feedback |

### Week 8 — Balance & ship

| Role | Task |
|------|------|
| Everyone | Act on playtest findings; writer tunes confidence numbers and difficulty; final deploy; tag release |

---

## Compressing this

- **Game jam (48–72h):** Weeks 1–2 collapse into "types + core loop on a 1-scene case."
  Skip AI (scripted only), skip settings/save. Ship the vertical slice with 2–3
  contradictions and a dashboard.
- **Half a semester:** Run weeks 1–4 as-is, then pick *either* AI *or* deep polish — not
  both — for the remaining time.

## Definition of done for the MVP

- One complete case, playable from main menu to scored dashboard.
- The present-evidence loop works with clear correct/incorrect feedback.
- Credibility rating, bias flagging, and notes all feed the final report.
- Deployed and loading on the live GitHub Pages URL.
- AI deliberation is a **bonus**, not a gate — scripted deliberation counts as done.
