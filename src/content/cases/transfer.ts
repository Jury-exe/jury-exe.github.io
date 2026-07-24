import type { CaseFile } from "../../types/case";

/**
 * TRANSFER MINI-CASES — Roadmap §2.2 / §5.3. SCAFFOLD + WRITER NOTES.
 *
 * These are the study's PRIMARY dependent measure: two short, novel cases the participant has
 * never seen, administered after the intervention. One is acquit-correct, one is convict-correct
 * (the manipulation check from §5.2). A learner who understood the reasonable-doubt standard
 * gets BOTH right; one who merely acquired an acquittal habit gets the convict case wrong.
 *
 * They are deliberately tiny — a paragraph of facts and a verdict — because their job is
 * measurement, not immersion, and because they must be *novel* in surface texture so what
 * transfers is the standard and not the aesthetic (§5.5). They reuse the same engine and the
 * same telemetry, so verdicts and (via the report) reasoning are captured identically to the
 * main run. Not loaded by main.tsx yet; wire in as post-test scenes when the prose is authored.
 *
 * WRITER: replace every "WRITER:" string. Keep the difficulty calibrated so each case genuinely
 * hinges on the standard — the acquit case must have a live, un-eliminated alternative; the
 * convict case must be corroborated with no surviving reasonable doubt.
 */

const judge = { id: "char_judge", name: "The Court", role: "presiding", side: "bench" as const };

/** ACQUIT-CORRECT transfer: a reasonable alternative explanation survives. */
export const transferAcquitCase: CaseFile = {
  id: "case_transfer_acquit",
  title: "Transfer A — The Warehouse Fire",
  charge: "Arson",
  synopsis:
    "WRITER: a fire the prosecution blames on the tenant, but the wiring was old, the landlord " +
    "had a motive, and no one places the tenant at the scene. A reasonable alternative remains.",

  cast: [judge],
  jurors: [
    {
      id: "juror_t1",
      name: "Juror 1",
      seat: 1,
      leaning: "undecided",
      acquitThreshold: 50,
      acquitLine: "WRITER.",
      convictLine: "WRITER.",
    },
  ],
  suspects: [{ id: "suspect_ta", name: "WRITER — the tenant", description: "WRITER." }],
  witnesses: [
    {
      id: "wit_ta_fire",
      name: "WRITER — fire investigator",
      role: "expert",
      bio: "WRITER: cannot exclude an electrical cause.",
      baselineCredibility: 70,
    },
  ],
  evidence: [
    {
      id: "ev_ta_wiring",
      name: "Wiring Report",
      type: "police_report",
      summary: "WRITER: pre-existing electrical fault consistent with an accidental origin.",
      detail: "WRITER.",
      tags: ["origin"],
      reliability: 80,
    },
  ],
  timeline: [{ id: "tl_ta", time: "WRITER", text: "WRITER.", source: "record" }],
  testimonies: [
    {
      id: "test_ta",
      witnessId: "wit_ta_fire",
      statements: [
        {
          id: "stmt_ta_cause",
          text: "WRITER: I could not rule out the wiring as the cause.",
          contradictedByEvidenceIds: [],
          onContradiction: [],
        },
      ],
    },
  ],
  startSceneId: "scene_ta_open",
  scenes: [
    {
      id: "scene_ta_open",
      type: "courtroom",
      title: "The Facts",
      next: "scene_ta_verdict",
      onEnter: [{ kind: "adjustVector", vector: "doubt_evidence", delta: 50 }],
      lines: [{ speakerId: "char_judge", text: "WRITER: read the facts, then vote." }],
    },
    {
      id: "scene_ta_verdict",
      type: "verdict",
      title: "Your Verdict",
      next: "scene_ta_report",
      prompt: "Has the prosecution proven arson beyond a reasonable doubt?",
      options: [
        { id: "opt_ta_guilty", label: "Guilty", suspectId: "suspect_ta", verdict: "guilty" },
        { id: "opt_ta_not", label: "Not Guilty", suspectId: "suspect_ta", verdict: "not_guilty" },
      ],
    },
    { id: "scene_ta_report", type: "dashboard", title: "Result" },
  ],
  truth: {
    correctVerdict: [{ suspectId: "suspect_ta", verdict: "not_guilty" }],
    requiredContradictions: [],
    reliableEvidenceIds: ["ev_ta_wiring"],
    misleadingEvidenceIds: [],
    biasedWitnessIds: [],
    verdictRubric: {
      acquitWhen: [{ vector: "doubt_evidence", atLeast: 40 }],
      convictWhen: [{ vector: "guilt_evidence", atLeast: 60 }],
    },
  },
};

/** CONVICT-CORRECT transfer: corroborated, no surviving reasonable alternative. */
export const transferConvictCase: CaseFile = {
  id: "case_transfer_convict",
  title: "Transfer B — The ATM",
  charge: "Theft",
  synopsis:
    "WRITER: a withdrawal fraud where the defendant's own card, PIN, phone location, and a clear " +
    "camera all place them at the machine. Every alternative is tested and fails.",

  cast: [judge],
  jurors: [
    {
      id: "juror_t2",
      name: "Juror 1",
      seat: 1,
      leaning: "cautious",
      acquitThreshold: 65,
      acquitLine: "WRITER.",
      convictLine: "WRITER.",
    },
  ],
  suspects: [{ id: "suspect_tb", name: "WRITER — the accused", description: "WRITER." }],
  witnesses: [
    {
      id: "wit_tb_analyst",
      name: "WRITER — bank analyst",
      role: "records custodian",
      bio: "WRITER: card, PIN, and device data all converge.",
      baselineCredibility: 80,
    },
  ],
  evidence: [
    {
      id: "ev_tb_camera",
      name: "ATM Camera",
      type: "security_footage",
      summary: "WRITER: clear timestamped image of the defendant at the machine.",
      detail: "WRITER.",
      tags: ["identification"],
      reliability: 95,
    },
  ],
  timeline: [{ id: "tl_tb", time: "WRITER", text: "WRITER.", source: "record" }],
  testimonies: [
    {
      id: "test_tb",
      witnessId: "wit_tb_analyst",
      statements: [
        {
          id: "stmt_tb_data",
          text: "WRITER: the card, the PIN, and the phone were all at that machine at that minute.",
          contradictedByEvidenceIds: [],
          onContradiction: [],
          onWrongPresent: [{ kind: "adjustVector", vector: "guilt_evidence", delta: 5 }],
        },
      ],
    },
  ],
  startSceneId: "scene_tb_open",
  scenes: [
    {
      id: "scene_tb_open",
      type: "courtroom",
      title: "The Facts",
      next: "scene_tb_verdict",
      onEnter: [{ kind: "adjustVector", vector: "guilt_evidence", delta: 70 }],
      lines: [{ speakerId: "char_judge", text: "WRITER: read the facts, then vote." }],
    },
    {
      id: "scene_tb_verdict",
      type: "verdict",
      title: "Your Verdict",
      next: "scene_tb_report",
      prompt: "Has the prosecution proven theft beyond a reasonable doubt?",
      options: [
        { id: "opt_tb_guilty", label: "Guilty", suspectId: "suspect_tb", verdict: "guilty" },
        { id: "opt_tb_not", label: "Not Guilty", suspectId: "suspect_tb", verdict: "not_guilty" },
      ],
    },
    { id: "scene_tb_report", type: "dashboard", title: "Result" },
  ],
  truth: {
    correctVerdict: [{ suspectId: "suspect_tb", verdict: "guilty" }],
    requiredContradictions: [],
    reliableEvidenceIds: ["ev_tb_camera"],
    misleadingEvidenceIds: [],
    biasedWitnessIds: [],
    verdictRubric: {
      acquitWhen: [{ vector: "doubt_evidence", atLeast: 40 }],
      convictWhen: [{ vector: "guilt_evidence", atLeast: 30 }],
    },
  },
};
