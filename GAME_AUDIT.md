# Jury.exe — Full Playthrough Audit & Research-Readiness Review

**Case reviewed:** `Commonwealth v. Evan Brooks — "The Last Broadcast"` (`src/content/cases/brooks.ts`, 58 scenes)
**Method:** complete source read of `src/` + hands-on playthrough in-browser (title → cutscene → summons/checkpoint choices → case board → evidence locker → live cross-examination of Lena Ortiz).
**Build gate:** `npm run check` passes (tsc `--noEmit`, strict). No test runner, no linter (by design).
**Framing of this document:** two audiences — (1) *design/craft* (is it good, is it fun, is it correct) and (2) *research* (is this a publishable serious-games study, and what would make it one for CHI / CHI PLAY / FDG / DiS / *Computers & Education* / *Simulation & Gaming*).

---

## 0. Executive summary

Jury.exe is an unusually **well-crafted, well-written, well-architected** interactive fiction about the *burden of proof*. The noir presentation is coherent, the writing is genuinely good, the data-driven state machine is clean, and the central pedagogical thesis — *"most likely guilty" ≠ "guilty beyond a reasonable doubt"* — is delivered with real discipline. As a **piece of civic-education media**, it is already strong.

As a **game**, it is closer to an *illustrated lecture with a quiz* than to a game: the outcome is on rails, the "correct" answer is telegraphed and unfailingly acquittal, feedback is immediate and didactic, there is almost no failure, scarcity, or meaningful branching, and the one tense mechanic (the objection clock) is bolted onto an otherwise frictionless read. That is *why it isn't very fun*: *the player's decisions rarely change anything, and they always know what the game wants.*

As a **research instrument**, it is **not yet publishable** at a serious venue, and the reasons are structural, not cosmetic. There is **no measurement of anything** — no logging, no pre/post, no consent, no control condition, a single stimulus case, and an outcome variable (the verdict) that is fixed, gameable, and confounded with an acquittal-demand characteristic. Right now you could not answer the question "does this game teach anyone anything?" because the software captures no data and the design cannot separate *learning the concept* from *learning what this game rewards*.

The good news: the content and engine are a strong enough foundation that the path from "nice educational toy" to "publishable serious-games study" is mostly **additive** — instrumentation, a second (guilt-correct) case, a real study design, and a handful of mechanical changes that make choices *matter*. This document is the map.

---

## 1. What it does right

These are real strengths. Keep them; several are publishable *contributions* if framed correctly.

### Craft & writing
- **The thesis is correct and rarely taught well.** The distinction between *probability of guilt* and *proof beyond reasonable doubt* (`scene_delib_4`, `explanation`) is the actual, non-obvious thing jurors get wrong in real life. The reveal's line — *"Reasonable doubt is not a loophole. It is the space where an innocent man survives a case that fits him"* — is the whole design in one sentence and it lands.
- **The case is genuinely ambiguous and internally consistent.** The timeline (`timeline[]`), the two viable suspects (Brooks / Vale), the forensics ("consistent with" vs "caused by"), the cropped-message artifact, the wiped grip on the award, the administrator-editable footage export — these are constructed with care and reward close reading. This is *good legal-reasoning content*, not window dressing.
- **The writing has a point of view and restraint.** Dr. Shah refusing to say more than the science allows; the "R. Vale Payments" folder; "he invented a laptop." The prose earns the noir frame.
- **It refuses to verdict-code characters by rendering.** Per the design notes, no figure is colored guilty/innocent; semantic color is reserved for the *player's own actions*. This is a principled choice and it is honored in the UI.

### Systems & architecture
- **Clean data-driven state machine.** Content emits `Effect[]`; the reducer (`gameReducer.ts`) is the single mutation point; scene transitions live in data. This is exactly right and makes the *research* modifications below cheap.
- **The AI-boundary discipline is exemplary.** `deliberationSnapshot` (`selectors.ts`) provably excludes `truth`; the answer key is read only in scoring and the reveal. If you write this up, the "never send the answer key to the LLM" boundary is a clean, defensible design pattern.
- **Graceful degradation.** Deliberation falls back to `scriptedLines` when the Worker is absent (it was absent locally — `wrangler` not installed — and the game stayed fully playable). Good.
- **`assertValidCase` catches dangling IDs in dev.** Prevents the silent-no-op class of content bug.

### UX / presentation
- **The persistent Evidence / Notes / Timeline dock is excellent** and updates contextually as exhibits are admitted — during the prosecution's opening the "Evan's Message" exhibit appeared in the dock with illustrated art. This is the best-feeling part of the interface.
- **The objection freeze-frame is the strongest mechanic.** Committing to "Objection" stops the clock, darkens the room, and presents the exhibits as a deliberate choice. When you land a contradiction, the statement strikes through, a note is written, and the doubt meter visibly moves (50→55 on Lena's overheard-shout line). That is a satisfying micro-loop.
- **The self-assessment beats are smart** ("how confident are you in your ability to remain impartial?", the pre-evidence checkpoint). These are *latent measurement hooks* — see §5.

---

## 2. Why it isn't very fun (with mechanisms, not vibes)

Each item below names the *mechanism* and the *fix direction*. This is the "make it a game" list.

### 2.1 The outcome is on a single rail, so choices don't matter
There is exactly **one meter**: `confidence[suspect_brooks]`, and `doubt = 100 − confidence` (`jurors.ts`). *Every* contradiction, jury question, and deliberation position pushes the **same** number, almost always in the **same** direction (toward acquittal). The jury verdict is a deterministic threshold function of that one number. Consequences of this:
- There is no real **branching**. Two very different players end up in the same place if their scalar lands in the same band.
- There is no **build order** or **synergy** — evidence doesn't combine, theories don't compete, nothing you find changes what else is available (leads are all forced; see 2.3).
- The meter is **monotonic and legible**, so the game telegraphs its own answer: doubt only ever goes up when you "play well," and "playing well" always means acquit. A player learns to *chase the meter*, not to *reason about proof*.

**Fix direction:** make the number a *vector*, not a scalar. Track guilt-evidence and doubt-evidence separately; track a **Brooks theory** and a **Vale theory** independently; let some evidence cut both ways. Then the verdict is a *judgment about a structured case*, not a threshold on one bar. (This also unlocks a *guilt-correct* case — §5.)

### 2.2 There is no real failure or scarcity, so there's no tension between the tense moments
- **Wrong `PRESENT_EVIDENCE` costs almost nothing** — it increments a hidden `wrongPresents` counter and (for most statements) applies an empty `onWrongPresent: []`. So the optimal strategy in the objection modal is *try exhibits until one sticks*. The "puzzle" of *which* exhibit contradicts *which* line collapses because guessing is free.
- **Jury questions** are capped (`allowed`) but their impact on the one meter is small and their content is pure upside, so the "cost of what you didn't ask" never bites.
- **No lose state.** You cannot hang yourself; the worst case is a hung jury, narrated neutrally. Nothing is *at risk*.

**Fix direction:** give wrong objections a real, visible cost (credibility with the room, a locked line, doubt *lost*). Make questions genuinely trade off. Consider a "you can be wrong and the game lets you be wrong" ending that isn't framed as the fail-state but *is* a worse outcome — an innocent convicted, shown as such at the reveal.

### 2.3 The "choice" hub isn't a choice
`scene_board` advertises agency — *"the only thing you are choosing is what you know when you walk into each room"* — but **all six leads are `required: true` and `sessions: 6`**, so you must take all six and the only freedom is *order*. The design comment even admits it. Ordering has almost no downstream effect because evidence unlocks are per-witness and additive. So a mechanic that *looks* like resource allocation is actually a forced checklist.

**Fix direction:** either make it a *true* triage (e.g., `sessions: 4` of 6 leads, non-required, with the un-called witnesses' contradictions genuinely unavailable at the verdict — and *named* in the debrief), or drop the pretense and make ordering matter (later witnesses react to what you established earlier). Right now it pays the UX cost of a hub without the payoff.

### 2.4 Pacing: ~50 lines of reading before the first interaction, per witness
Each witness is `direct` (Lena: **25 lines**) → `cross` (**26 lines**) → `evidence_review` → **then** the interactive `cross_examination`. Measured in the playthrough. Six witnesses of this cadence is a lot of "click Skip to end, click Continue" between the moments that ask anything of the player. The dialogue advance affordance is also **inconsistent** — the primary button is "Skip line" until the final line finishes typing, then becomes "Continue," and there's a separate inline "CONTINUE"; I (and a first-timer will) briefly got lost re-clicking.

**Fix direction:** compress direct/cross prose hard (they exist mainly to set up the interactive lines); let the player *interrupt* dialogue to object rather than reading a full transcript then re-reading it in "Transcript Review"; unify the advance control (clicking the dialogue box should advance; last line should present one obvious Continue).

### 2.5 Structural repetition
All six witnesses run the identical scene chain. By witness three the player knows the rhythm exactly, which turns "reasoning about a trial" into "executing a form." Variation exists (a `balance` ledger after Cole, `choice` interpretations for the fingerprints/footage) but it's sparse.

**Fix direction:** vary the verb per witness — one witness is *only* a credibility read, one is *only* a timeline reconciliation, one is a genuine two-suspect fork. Fewer, more distinct encounters beats six identical ones.

### 2.6 The clock fights onboarding (this one is also a research bug — see §3.1)
The objection timer **auto-starts on scene entry** with no ready-beat. Arriving from the static evidence locker into a live clock, **I missed line 1 of the very first cross — Lena's identification, a *required* contradiction — before I understood the mechanic**, and it is *irreversible* ("The line stands. You said nothing in time," Objection disabled). Tension is good; losing a scored, required beat to a UI transition is not.

---

## 3. Bugs, correctness, and technical issues found

Concrete, with locations.

### 3.1 The objection clock starts with no grace period and silently burns the first line *(highest-impact)*
`CrossExamination.tsx`: the rAF clock runs whenever `live && !frozen`. On mount there is no "press to begin" gate, so the window on `statementIndex 0` is already draining while the player orients. In the playthrough the first required contradiction (`stmt_lena_id`) auto-missed. Because `MISS_STATEMENT` is irreversible and `contradictionsFound` feeds scoring, **this injects UI-driven noise directly into the primary outcome measure.** Fix: don't arm the clock until first interaction (or a per-scene "The witness is sworn — begin" gate).

### 3.2 Accessibility path *removes the core mechanic* (silent between-subjects confound)
`CrossExamination.tsx:105` — under `prefers-reduced-motion: reduce`, the clock effect returns early and **the window never closes**. A reduced-motion player plays a fundamentally *different, untimed* game. That's a humane instinct, but for a study it means an uncontrolled participant-level manipulation of the independent variable. Make the reduced-motion mode an explicit, *logged* condition (e.g., a fixed long timer, or an opt-in "untimed mode" recorded in telemetry).

### 3.3 Character name inconsistency: "Marcus Reed" vs "Marcus Webb" *(content bug, visible in UI)*
Witness is `wit_marcus` **"Marcus Reed"** (`brooks.ts:109`, and every testimony/timeline reference), but the case-board lead label is **"Call Marcus Webb"** (`brooks.ts:1011`). Visible on the board in play. `assertValidCase` won't catch it (labels aren't IDs). Pick one surname.

### 3.4 Dead / unused mechanics and content
- **`allowCredibilityRating` is `false` on every cross-examination** (all six) and the credibility rating is instead collected in `witness_assessment` scenes. The `allowCredibilityRating` branch of `CrossExaminationScene` is dead. Either wire it or delete it from the type.
- **`mvpCase` (`src/content/cases/mvp.ts`) is orphaned** — never imported; `main.tsx` hardcodes `brooksCase`. It's a second, smaller case sitting unused (and it's exactly what you need for counterbalancing — §5).
- **Evan Brooks never gets a `witness_assessment`** (5 assessment scenes for 6 witnesses; his flow ends at `scene_evan_question`). The defendant-who-admits-lying is the single most interesting credibility judgment in the case and it's never elicited. His `baselineCredibility: 55` is authored but unreachable by scoring.

### 3.5 Scoring validity issues (these matter *more* for research than for play)
- **`verdictCorrect` is fixed to `not_guilty` and binary.** `truth.correctVerdict = [{ suspect_brooks, not_guilty }]`. A participant who reflexively acquits scores "correct" with zero reasoning. The outcome measure cannot distinguish *learning* from *response bias*. (See §5 — this is the single biggest threat to construct validity.)
- **`biasAccuracy` double-counts a coarse signal.** It rewards flagging exactly the four biased witnesses *and* not flagging the two honest ones — but bias-flagging is a single binary per statement with no cost, so it's guess-friendly, and the ±nothing structure means the measure is close to "did you flag ~4 people."
- **`credibilityAccuracy` uses a ±20 band** on a 5-point scale where adjacent options are 20 apart — so "off by one notch" counts as accurate. The measure is nearly binary and easy to satisfy.
- **`doubt` in the report is the same scalar as the guilt meter**, so "reasonable doubt built," "verdict," and "jury outcome" are **not independent** — they're one number displayed three ways. A dashboard that looks like a multi-factor score is largely one factor.
- **`onWrongPresent` is empty for nearly all statements**, so `wrongPresents` is a free-to-inflate vanity metric, not a penalty.

### 3.6 No persistence, no recovery, no data
State lives only in React memory (`GameContext`); a reload is a full reset (`RESET`). Fine for a toy; fatal for a fielded study (a dropped connection loses a participant). And nothing is written anywhere — see §4.

### 3.7 Docs/code drift (already flagged in-repo, restating for completeness)
`GameState` has grown well past `docs/DATA_MODEL.md §2` (`leadsTaken`, `missedStatements`, `statementIndex`, `choices`, `verdicts`, …) and two scene types (`cutscene`, `case_board`) postdate the docs. The type is the contract; the doc trails it. For a paper's reproducibility appendix you'll want these reconciled.

---

## 4. The research instrumentation gap (there is none)

This is the crux of "make it research-level." **The application currently measures nothing and records nothing.** A full-text search for `localStorage`, `fetch`(analytics), `timestamp`(events), `consent`, `survey`, `pretest`/`posttest` finds *zero* instrumentation. Concretely, none of the following exist:

- **No event logging.** Every decision the player makes — which lead first, which line objected, which exhibit presented (right/wrong), presses, bias flags, credibility ratings, jury questions spent, each deliberation position, time-on-line, time-to-object, the initial ballot, the final verdict — is computed into transient state and then **thrown away** at `RESET`. This is the entire behavioral dataset of the study and it is not captured.
- **No timing data.** The one mechanic that is time-based (the clock) doesn't record *how long* the player took, only hit/miss.
- **No participant identity / session id / condition assignment.** No way to tie a run to a person or a condition.
- **No consent / IRB flow.** A human-subjects study needs informed consent captured before data collection; there is no screen for it.
- **No pre-test / post-test / transfer task.** There is no measure of what the player *knew or believed before* vs *after*, and no *near/far transfer* item (a new mini-scenario) to test whether any learning generalizes beyond this one story.
- **No demographic / covariate capture** (prior jury service, legal training, education, need-for-cognition, actively-open-minded-thinking — the covariates a reviewer will expect).
- **No export.** Even if you logged, there's no way to get the data out.

Until this is fixed, **no empirical claim is possible.** "It seems educational" is not a result.

---

## 5. Research methodology evaluation — is this publishable, and how does it become so?

Short answer: **not as-is, but the gap is closable.** Below is an honest appraisal against the norms of top serious-games / learning-science venues, followed by a concrete study design.

### 5.1 What construct are you actually measuring? (You must name it.)
Right now the game *teaches* something but the project never states **a research question, a construct, or a hypothesis.** A publishable version must commit, e.g.:

> **RQ:** Does an interactive juror-simulation improve laypeople's *application of the reasonable-doubt standard* — specifically their ability to withhold conviction when a reasonable alternative explanation remains — relative to [a control], and does the effect transfer to a novel case?

That names a construct (*normative application of the burden of proof*), an outcome (*conviction/acquittal decisions + justification quality on new material*), and a transfer claim. Everything else follows from this.

### 5.2 The single biggest validity threat: the game telegraphs "acquit"
Because **the correct verdict is always `not_guilty`**, the meter only moves toward acquittal, and the reveal confirms an *actually-innocent* defendant, the game is indistinguishable from one that simply *induces an acquittal habit* (a demand characteristic / response set). A reviewer will immediately ask: *did participants learn the standard, or learn that "the answer is not guilty"?* You cannot currently answer this, and the design makes the wrong answer easy.

**This is fixable and the fix is high-value:**
1. **Ship at least one case where the correct verdict is `guilty`** (the state *did* meet its burden — strong, tested, corroborated evidence with no surviving reasonable alternative). `mvpCase` is a head start. A learner who has *understood* the standard will convict here and acquit Brooks; a learner who has merely acquired an acquittal bias will get this one wrong. **That contrast is your actual dependent measure** and it turns a demand-characteristic weakness into a clean manipulation check.
2. **Reveal should stop asserting a specific true culprit as the lesson.** Naming Vale as the real killer subtly teaches "acquit *because you can identify someone else*," which **contradicts** the very instruction (`opt_focus_evan`, `opt_law_alternative`: you need *not* name another perpetrator). Consider a reveal that sometimes leaves the truth genuinely unknown — reasonable doubt that is *not* redeemed by a tidy answer is the harder, truer lesson and removes the "find the real killer" confound.

### 5.3 Design of a study a top venue would accept
A defensible first study (think CHI / CHI PLAY full paper, or *Computers & Education* / *Simulation & Gaming*):

- **Design:** randomized controlled experiment, between-subjects, pre-registered (OSF/AsPredicted).
- **Conditions (≥3):**
  1. **Game** (Jury.exe).
  2. **Content-matched control** — the *same* case facts and the *same* reasonable-doubt instruction delivered as a **static reading / vignette** (no interactivity). This isolates *interactivity/simulation* from *content*. Without it, any effect is attributable to "we told them the rule," not the game.
  3. **Active control** — an unrelated but engaging task, or the legal instruction alone (a "jury instructions" text, as courts actually give). Distinguishes learning from mere engagement/time-on-task.
- **Outcomes (multi-measure, since the construct is latent):**
  - **Verdict correctness on transfer cases** — ≥2 *new* mini-cases the participant has never seen, one *acquit-correct*, one *convict-correct* (the manipulation check from 5.2). This is the primary DV.
  - **Justification quality** — a short free-text rationale, coded (blind, 2 raters, report reliability) for whether it invokes the standard correctly vs. probabilistic guilt.
  - **A validated-or-piloted knowledge instrument** — items on burden of proof, presumption of innocence, "not guilty ≠ innocent," "you need not identify the real perpetrator." Pilot for reliability (report Cronbach's α).
  - **Calibration / bias** — pre/post shift on a standardized juror-bias or pretrial-bias scale (there are established instruments in the psych-law literature; select and cite, don't invent).
  - **Behavioral process data** from the game (once logged) as *mechanism* variables — do players who *find more contradictions* / *build more doubt* / *get delib-4 right* show larger transfer gains? This is where the game earns its keep over a vignette: you can open the black box.
- **Retention:** a delayed post-test (e.g., 1–2 weeks) — learning-science reviewers expect durability, not just immediate lift.
- **Analysis:** pre-registered primary test (e.g., logistic regression on transfer-verdict correctness × condition), effect sizes with CIs, not just p-values; power analysis up front.
- **Ethics:** IRB approval, informed consent screen, debrief (especially given the emotionally loaded "innocent man convicted" framing).

### 5.4 Why the game (not a vignette) is the *contribution* — and how to make that argument land
A reviewer's sharpest question will be *"why a game?"* Your honest answers, each of which implies a design/measurement task:
- **The game elicits process data a vignette can't** — the *sequence and timing* of belief revision (which contradiction flipped them, how doubt accumulated). Log it and analyze it as mediation.
- **The objection clock operationalizes a real cognitive claim** — that jurors fail to challenge testimony in the moment. If you keep the clock, *study it*: does time-pressure-to-object change reasoning vs. an untimed condition? That's a second, cleaner paper.
- **The two-suspect structure lets you measure the specific error** the reveal is about ("acquit only if you can name another suspect"). Instrument `scene_delib_2` / `scene_delib_4` choices as items.

Frame the paper around **"a simulation that makes the standard *procedural* rather than *declarative*, and the process telemetry that shows whether that changes juror reasoning."** That is a CHI-shaped contribution. "We made an educational game and people liked it" is not.

### 5.5 External validity / generalizability limits to state honestly
- **N = 1 case** (Brooks) means you're measuring learning *of a scenario* as much as *of a concept*. You need ≥2–3 cases, counterbalanced, with verdict-direction varied, to claim the concept.
- The case is **authored to a thesis** (Vale did it, police tunnel-visioned). Real reasonable-doubt situations are messier; over-tidy cases can teach a *pattern* ("distrust the cops, acquit") rather than a *standard*. Vary the texture across cases so the invariant the player extracts is the *standard*, not the *aesthetic*.
- **Recruitment:** Prolific/MTurk laypeople ≠ empaneled jurors; state it, and consider a jury-eligible sample for a stronger claim.

---

## 6. Prioritized recommendations

### P0 — required before *any* study is possible
1. **Add an event-logging layer.** A tiny middleware around `dispatch` in `GameContext` can serialize every action with a timestamp, a session id, and the condition — the reducer is already the single choke point, so this is a ~1-file change. Persist to `localStorage` and POST to an endpoint (or the existing Worker) on scene transitions. **Nothing else in §5 matters until this exists.**
2. **Consent + participant/session id + condition assignment screen** before the title, gated and logged.
3. **Fix the clock-onboarding bug (§3.1)** — don't arm the timer until first interaction. It's contaminating your primary behavioral measure.
4. **Add a `guilt`-correct case (§5.2).** Promote/rework `mvpCase`. Without a convict-correct scenario you cannot rule out acquittal bias, and that single alternative explanation will sink the paper.

### P1 — makes it a study worth running
5. **Build pre-test / post-test / transfer mini-cases** as first-class scenes (they can reuse the engine — a transfer case is just another `CaseFile` with logging).
6. **Content-matched static control** build (same facts, no interactivity) — you need it for the causal claim; it's cheap given the data-driven content.
7. **Split the guilt scalar into a vector (§2.1)** so the verdict is a judgment over structure, not a threshold on one bar — this simultaneously improves *fun* and *construct validity*.
8. **Reconcile `DATA_MODEL.md` with `state.ts`** for the reproducibility appendix.

### P2 — makes it fun (and improves engagement covariates)
9. **Give wrong objections a real cost; make jury questions a real trade-off (§2.2).**
10. **Make the board a true triage or drop it (§2.3).**
11. **Cut direct/cross prose ~40–50% and let the player interrupt to object (§2.4).**
12. **Vary the verb per witness (§2.5).**
13. **Fix the Marcus Reed/Webb name (§3.3); remove dead `allowCredibilityRating` / orphaned mvp; give Evan a credibility read (§3.4).**
14. **Reconsider the "true culprit" reveal (§5.2.2)** — at least one case should leave the doubt unresolved.

### P3 — reach venue polish
15. Delayed-retention testing; validated bias instrument; blinded rationale coding; pre-registration; power analysis; effect sizes with CIs.

---

## 7. Bottom line for the researcher

You have built the *hard* half — a legally literate, emotionally credible, technically clean simulation of a real reasoning failure. What's missing is the half that makes it *research*: **it measures nothing, it can't tell learning from an acquittal reflex, and it runs on one case that always ends the same way.**

Do these four things and you have a fielded study instead of a demo: **(1) log every decision, (2) add consent + conditions, (3) add at least one case where the right answer is *guilty*, (4) test transfer to novel cases with a content-matched control.** Do the "make it a game" items (vectorize the meter, add cost, real triage) and you also get the engagement and the process-telemetry story that answers *"why a game and not a pamphlet?"* — which is the question that decides whether this lands at a top venue.

The concept is strong enough to be worth all of it.

---

### Appendix A — flow as played
`scene_cut_open` (cutscene) → `scene_summons` (choice: impartiality self-rating) → `scene_arraign` / `scene_open_pros` / `scene_open_def` (courtroom, ~7–8 lines each) → `scene_checkpoint` (choice: "opening statements aren't evidence") → `scene_cut_recess` → **`scene_board`** (6 required leads / 6 sessions) → per-witness chain ×6: `direct` (25 lines) → `cross` (26 lines) → `evidence_review` (requireAll) → **`cross_examination`** (live clock) → `jury_question` → `witness_assessment` (5 of 6) → back to board → `scene_closing` → `scene_initial_vote` → `scene_delib_1..4` (4 → graded burden-of-proof item) → `scene_delib_room` (AI/scripted) → `scene_final_vote` (verdict) → `scene_cut_verdict` → `scene_reveal` → `scene_report` (dashboard).

### Appendix B — files that carry the load
`content/cases/brooks.ts` (all content) · `store/gameReducer.ts` (sole mutation point — **add logging here**) · `engine/scoring.ts` + `engine/jurors.ts` (the single scalar, the fixed verdict) · `components/scenes/CrossExamination.tsx` (the clock, the onboarding bug, the reduced-motion confound) · `store/selectors.ts` (`deliberationSnapshot` — the clean AI boundary) · `content/cases/mvp.ts` (orphaned — your second-case head start).
