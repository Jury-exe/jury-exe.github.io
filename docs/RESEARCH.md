# Jury.exe — Research Methodology & Instrumentation

This document is the research half of the technical-audit roadmap (`jury_exe_suggestions.pdf`,
`GAME_AUDIT.md`). It pairs each research requirement with (a) what now exists in the codebase to
support it and (b) the external process the research team must still run. Engineering items are
implemented; **process items marked "TEAM" cannot be done in software** — pre-registration, IRB
approval, a G\*Power run, licensing a validated scale, and a two-rater coding study are human/
institutional steps, and the code below only provides their hooks.

Cross-references use the section numbers from the audit (`§`).

---

## 0. What shipped in code vs. what the team must still do

| Roadmap item | Status in code | Team still owns |
|---|---|---|
| §1.1 Telemetry / event logging | **Done** — `src/telemetry/telemetry.ts`, middleware in `store/GameContext.tsx`, export button on the debrief | Decide retention/hosting if the optional POST sink is enabled |
| §1.2 Consent / IRB / session onboarding | **Partly removed** — `components/onboarding/Onboarding.tsx` still collects covariates before the title, but the placeholder consent screen was deleted | Write the **IRB-approved** consent form and re-add it as the first onboarding step before fielding |
| §1.3 Objection-clock instant-burn | **Done** — "witness sworn — begin" gate in `CrossExamination.tsx` | — |
| §1.4 Guilt-correct case | **Scaffolded** — `content/cases/guilt.ts` (structure + vector rubric, playable, thin prose) | Author the prose to Brooks-level craft; playtest thresholds |
| §2.1 Scalar → vector meter | **Engine done** — `adjustVector` Effect, `caseVectors` state, `structuredVerdict`, `verdictRubric` | Decide whether to migrate Brooks to vectors or keep it scalar |
| §2.2 Control + transfer modules | **Control removed** — `StaticControl.tsx` deleted; only `content/cases/transfer.ts` remains | Author transfer prose; rebuild a control arm if the RCT is actually run |
| §2.3 Accessibility timer confound | **Done** — reduced-motion is now a logged `timingMode` condition | Treat `timingMode` as a covariate/exclusion in analysis |
| §2.4 Doc drift | **Done** — `docs/DATA_MODEL.md` reconciled | — |
| §3.1 Content/logic fixes | **Done** — Marcus Reed name, Evan assessment scene, dead `allowCredibilityRating` purged; reveal note added | Author the softened/unresolved reveal (see §2.1 below) |
| §3.2 Mechanics tuning | **Done** — wrong-present standing penalty, board triage | Playtest penalty/triage balance |
| §4.1–4.5 Methodology | **This document** | Run the external processes below |

---

## 1. Research question, construct, hypotheses (§4.1, §5.1)

**Construct:** normative *application of the reasonable-doubt standard* — withholding conviction
when a reasonable alternative explanation survives, **and** convicting when the evidence clears
the burden with no such alternative. (Both directions matter; a one-directional "acquit more"
shift is response bias, not learning — §5.2.)

**RQ:** Does the interactive juror simulation improve laypeople's application of the reasonable-
doubt standard relative to a content-matched static control, and does any effect transfer to
novel cases?

**Directional hypotheses (register these verbatim):**

- **H1 (transfer, primary).** Game participants achieve higher verdict-correctness across the two
  transfer cases (one acquit-correct, one convict-correct) than static-control participants.
- **H2 (manipulation check / no acquittal habit).** The game's advantage holds on the
  **convict-correct** transfer case specifically — i.e. it is not explained by a general acquittal
  shift.
- **H3 (justification quality).** Game participants' free-text rationales invoke the standard
  (burden of proof, "not guilty ≠ innocent", no need to name a perpetrator) more often than
  controls', by blinded coding (§4.4).
- **H4 (mechanism, exploratory).** Within the game arm, process telemetry (contradictions found,
  doubt built, correctness on `scene_delib_4`) predicts transfer correctness.
- **H5 (retention, secondary).** The H1 effect persists at the 1–2 week follow-up (§4.5).

**TEAM — §4.1 pre-registration.** File on OSF or AsPredicted **before** data collection. A
template is in Appendix A. Registering H1–H3 as confirmatory and H4–H5 as secondary/exploratory
is what protects against HARKing.

---

## 2. Design (§2.1, §2.2, §5.3)

> **Stale as of the single-arm cut.** The build now ships **one arm**: everybody plays the game.
> The round-robin assignment, the `jury_exe_arm_counter` cursor, and the static-control screen
> were all removed; `ExperimentCondition` is the single value `"game"` and nothing routes on it.
> The design below is the plan to restore if the RCT is actually fielded.

Randomized, between-subjects, pre-registered. Condition would be assigned **in software** at
onboarding, stored on the session as `meta.condition`, and logged.

**Arms:**

1. `game` — full Jury.exe. *(the only arm that exists today)*
2. `static_control` — same case facts + the same reasonable-doubt instruction as a non-interactive
   reading, then verdict + rationale. **Removed** — it composed its text from the `CaseFile`, so it
   can be rebuilt from `git log` (`components/StaticControl.tsx`) without re-authoring content.
3. `active_control` — engagement-matched but off-construct (e.g. plain jury-instructions text, or
   an unrelated task). **TEAM:** author this arm's content; no screen was ever wired.
   Distinguishes learning from time-on-task.

**Counterbalancing the stimulus (§5.5).** Present the guilt-correct case (`guilt.ts`) and Brooks
in counterbalanced order across participants so verdict-direction is not confounded with the
concept. Both feed the same telemetry and scoring.

### 2.1 The vector meter and the "true-culprit" reveal

The single scalar `confidence[defendant]` made the game monotonic and telegraphed "acquit"
(§2.1/§5.2). The engine now supports **independent case vectors** (`adjustVector` → `caseVectors`)
and a **structured verdict rubric** (`CaseTruth.verdictRubric`, evaluated by
`engine/jurors.ts:structuredVerdict`, consumed by `engine/scoring.ts`). A case with a rubric is
graded on the vectors the player actually built, so a *reasoned conviction* on the guilt-correct
case scores correct. Brooks still runs on the scalar (no rubric) and is unchanged; migrating it is
optional and noted in `guilt.ts`.

**Reveal (§3.1 / §5.2.2) — TEAM prose.** Naming Vale as the definite killer teaches "acquit
*because* you can point to someone else," contradicting the instruction that you need not identify
a perpetrator. Fix, authored (not code): soften Brooks's reveal so Vale is the strongest *unproven*
possibility, and/or lean on `guilt.ts`, whose reveal deliberately hands the player **no** tidy
alternative culprit. At least one case in the battery should leave the truth genuinely unresolved.

---

## 3. Measures

### 3.1 Primary & secondary outcomes
- **Transfer verdict-correctness** (primary): `content/cases/transfer.ts` — `transferAcquitCase`
  and `transferConvictCase`. Each is a short novel case with a `verdictRubric`. **TEAM:** author
  prose; keep each genuinely hinged on the standard.
- **Justification quality**: free-text rationale, to be collected after each transfer verdict.
  Nothing collects one today — the control screen that logged `control.rationale` is gone.
  Blind-coded — §4.4.
- **Knowledge instrument**: short burden-of-proof item set. **TEAM:** pilot and report Cronbach's α.
- **Retention**: delayed re-test — §4.5.

### 3.2 Behavioral / process telemetry (§1.1)
Every reducer action is logged with a timestamp, sequence number, and the scene it occurred in
(`store/GameContext.tsx`). Custom events add timing the actions don't carry:

| Event `type` | Payload | Purpose |
|---|---|---|
| `session.begin` | `{timingMode}` | timing assignment |
| `run.begin` | — | title → play |
| `scene.enter` | — (scene in `scene`) | pacing / sequence, POST batch boundary |
| `objection.armed` | `{timingMode}` | ready-gate engaged (§1.3) |
| `objection.present` | `{statementId, evidenceId, hit, timeToObjectMs}` | belief-revision timing & accuracy |
| `objection.timeout` | `{statementId, catchable, windowMs}` | lines let stand |
| `PRESENT_EVIDENCE` / `CHOOSE_OPTION` / `TAKE_LEAD` / `SUBMIT_VERDICT` / … | action fields | full decision trace |

`timeToObjectMs` is `null` under the untimed (reduced-motion) mode. **No event carries PII and
none carries `caseFile.truth`** — the answer-key boundary that also protects the AI worker
(`store/selectors.ts`) is preserved here.

**Sink.** localStorage is the source of truth; the debrief's *Export run data (JSON)* button
downloads `run_<sessionId>.json`. An optional async POST (`POST_ENDPOINT` in `telemetry.ts`, null
by default) can mirror batches to the Cloudflare Worker on scene transitions if the team stands up
a storage binding.

### 3.3 Covariates (§4.3)
Gathered at onboarding into `meta.covariates`: age band, education, prior jury service, legal
training, and a placeholder attitude block (`scaleResponses`). **TEAM — license a validated
instrument** (e.g. the Revised Legal Attitudes Questionnaire, or a Pretrial-Attitudes / juror-bias
scale) and replace the placeholder items in `Onboarding.tsx`; do not report psychometrics on the
placeholder strings. Reverse-scored items and subscale scoring are computed at analysis time from
the raw `scaleResponses`. `timingMode` is also a covariate (or an exclusion) per §2.3.

---

## 4. Analysis & rigor (§4.2, §4.4, §4.5)

### 4.1 Power (§4.2) — TEAM
Run G\*Power a priori. For a two-group comparison of transfer-correctness at a medium effect
(d = 0.5, α = .05, 1 − β = .80) the ballpark is **~64/arm (~128 total)** for a two-tailed t-test;
a logistic model with covariates or a ≥3-arm ANOVA changes this. Compute for the actual registered
test and recruit to it. Do not pick N by convenience.

### 4.2 Primary test — TEAM (register)
Logistic regression of transfer-verdict correctness on condition (+ covariates), reporting effect
sizes with CIs, not just p-values. H2 is the condition × case-direction interaction (or the
simple effect on the convict-correct case).

### 4.3 Qualitative rationale coding (§4.4) — TEAM
Rubric scoring each rationale 0–2 on three dimensions: **(a) fact retention**, **(b) burden-of-
proof understanding** (does it apply "beyond reasonable doubt," not "probably did it"), **(c)
logical consistency** (verdict follows from the reasons; does not require naming a culprit). Two
raters, double-blind to condition; report inter-rater reliability (Cohen's κ, target ≥ .80) and
adjudicate disagreements. The app already stores rationale text for coding; keep exports blinded by
stripping `meta.condition` before handing files to raters.

### 4.4 Retention / transfer (§4.5) — TEAM
Asynchronous 1–2 week follow-up with a **novel** text-only scenario testing near/far transfer of
the standard. Implementable with the same engine (another `CaseFile` + logging) or as an external
survey keyed to `participantId`. Pre-register the follow-up window and attrition handling.

---

## Appendix A — Pre-registration template (fill and file before collection)

```
Title:
Hypotheses (confirmatory): H1, H2, H3 as stated in RESEARCH.md §1
Hypotheses (secondary/exploratory): H4 (mechanism), H5 (retention)
Design: between-subjects RCT; arms = game / static_control / active_control
Randomization: software round-robin (telemetry.beginSession), counterbalanced case order
Primary DV: transfer-verdict correctness (acquit-correct + convict-correct)
Secondary DVs: justification-quality code; knowledge items; delayed retention
Covariates: age band, education, prior jury service, legal training, attitude scale, timingMode
Sample size & stopping rule: from a priori G*Power (§4.1) — N = ____ ; no optional stopping
Primary analysis: logistic regression, correctness ~ condition + covariates; α = .05, two-tailed
Exclusions: incomplete consent; failed attention checks; (decide) untimed timingMode
Transformations / scoring: reverse-scored scale items; subscale means; blinded rationale coding (κ)
```

## Appendix B — Wiring the study battery (engineering checklist)

1. Author prose for `guilt.ts`, `transfer.ts`, and the active-control screen.
2. Rebuild the control arm(s) and the software randomization removed in the single-arm cut.
3. Add a post-run flow that presents both transfer cases (counterbalanced) + a rationale prompt,
   logging verdicts/rationales in every arm.
4. Decide Brooks scalar-vs-vector; if migrating, replace its `adjustConfidence` with `adjustVector`
   and add a `verdictRubric`.
5. Re-add an IRB-approved consent step at the front of onboarding, and swap the placeholder
   attitude items for a licensed instrument.
6. (Optional) stand up the Worker `/log` sink and set `POST_ENDPOINT`.
7. Pre-register; run G\*Power; recruit to N.
```
