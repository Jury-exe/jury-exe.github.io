import type { CaseFile } from "../../types/case";

/**
 * GUILT-CORRECT CASE — Roadmap §1.4 / §5.2 (the counterbalance case). SCAFFOLD + WRITER NOTES.
 *
 * The single biggest validity threat to the study is that Brooks always demands an acquittal:
 * a participant who reflexively votes "not guilty" scores correct with zero reasoning, so the
 * outcome measure cannot separate *understanding the standard* from *an acquittal habit*. The
 * fix is a case where the prosecution's evidence genuinely meets the burden — strong, tested,
 * corroborated, with no surviving reasonable alternative — and the correct verdict is GUILTY.
 * A learner who understood the standard convicts here and acquits Brooks; one who merely
 * acquired an acquittal bias gets this one wrong. That contrast is the actual dependent measure.
 *
 * This file is a *scaffold*: the structure, ids, the vector/rubric wiring, and the scoring hook
 * are complete and type-check, and it is playable end to end, but the prose is deliberately thin
 * and marked WRITER for your team to bring up to Brooks-level craft. It is NOT yet loaded by
 * main.tsx; wire it in behind the condition assignment when the content is ready.
 *
 * It demonstrates the §2.1 vector model: `adjustVector` moves independent `guilt_evidence` and
 * `doubt_evidence` accumulators, and `truth.verdictRubric` grades the verdict as a judgment over
 * those vectors rather than a fixed answer key — so a *reasoned* conviction scores correct.
 */
export const guiltCase: CaseFile = {
  id: "case_guilt",
  title: "Commonwealth v. Dana Holt",
  charge: "Armed robbery",
  synopsis:
    "WRITER: A liquor-store robbery where the case against Holt is strong and corroborated — " +
    "a clear timestamped camera identification, recovered marked bills, and a matching weapon — " +
    "and every defense theory is tested and fails. The correct verdict is guilty.",

  cast: [
    { id: "char_judge", name: "Judge Amara Fell", role: "presiding", side: "bench" },
    { id: "char_pros", name: "ADA Reyes", role: "for the Commonwealth", side: "prosecution" },
    { id: "char_def", name: "Ms. Okafor", role: "for the defense", side: "defense" },
  ],

  jurors: [
    {
      id: "juror_one",
      name: "Juror 1",
      seat: 1,
      leaning: "cautious",
      // Higher bar than Brooks's jurors: here the evidence should clear it, so a well-reasoned
      // player convicts. WRITER: tune thresholds against playtest once the content is in.
      acquitThreshold: 65,
      acquitLine: "WRITER: the doubt line for a juror who nearly convicted but hesitated.",
      convictLine: "WRITER: the conviction line for a juror the evidence persuaded.",
    },
  ],

  suspects: [
    {
      id: "suspect_holt",
      name: "Dana Holt",
      description: "WRITER: the accused. Prior unrelated record; identified on clear footage.",
    },
  ],

  witnesses: [
    {
      id: "wit_clerk",
      name: "WRITER — store clerk",
      role: "eyewitness / victim",
      bio: "WRITER: present during the robbery; identification corroborated by the camera.",
      baselineCredibility: 75,
    },
  ],

  evidence: [
    {
      id: "ev_store_camera",
      name: "Register Camera Still",
      type: "security_footage",
      summary: "WRITER: clear, well-lit, timestamped image of the robber at the register.",
      detail: "WRITER: the face is unobstructed; the timestamp matches the 911 call to the second.",
      tags: ["identification"],
      reliability: 95,
    },
    {
      id: "ev_marked_bills",
      name: "Recovered Marked Bills",
      type: "physical_item",
      summary: "WRITER: bait bills from the register drawer, recovered on the defendant.",
      detail: "WRITER: serial numbers logged before the robbery; chain of custody intact.",
      tags: ["proceeds"],
      reliability: 90,
    },
  ],

  timeline: [
    { id: "tl_g1", time: "11:42 PM", text: "WRITER: the register camera timestamps the robbery.", source: "record" },
    { id: "tl_g2", time: "12:10 AM", text: "WRITER: marked bills recovered on the defendant nearby.", source: "record" },
  ],

  testimonies: [
    {
      id: "test_clerk",
      witnessId: "wit_clerk",
      statements: [
        {
          id: "stmt_clerk_id",
          text: "WRITER: I saw his face clearly under the register light. It was him.",
          // In a guilt-correct case the identification is corroborated, so an attempt to
          // "contradict" it with the camera FAILS and costs standing (§3.2). No real
          // contradiction exists on this line — that is the point.
          contradictedByEvidenceIds: [],
          onContradiction: [],
          onWrongPresent: [
            { kind: "adjustVector", vector: "guilt_evidence", delta: 4 },
            { kind: "addNote", text: "The camera confirms the clerk rather than contradicting him." },
          ],
        },
      ],
    },
  ],

  startSceneId: "scene_g_open",

  scenes: [
    {
      id: "scene_g_open",
      type: "courtroom",
      title: "The Courtroom",
      phase: "The Charge",
      next: "scene_g_review",
      // The prosecution establishes corroborated guilt as the case opens — independent vectors.
      onEnter: [
        { kind: "adjustVector", vector: "guilt_evidence", delta: 30 },
        { kind: "unlockTimeline", entryId: "tl_g1" },
        { kind: "unlockTimeline", entryId: "tl_g2" },
      ],
      lines: [
        { speakerId: "char_judge", text: "The prosecution carries the burden. Proceed." },
        { speakerId: "char_pros", text: "WRITER: opening — the camera, the marked bills, the weapon, each corroborating the others." },
      ],
    },
    {
      id: "scene_g_review",
      type: "evidence_review",
      title: "Evidence Locker",
      next: "scene_g_cross",
      requireAll: true,
      prompt: "Open the exhibits the Commonwealth entered.",
      evidenceIds: ["ev_store_camera", "ev_marked_bills"],
    },
    {
      id: "scene_g_cross",
      type: "cross_examination",
      title: "Cross-Examination",
      next: "scene_g_assess",
      testimonyId: "test_clerk",
      allowBiasFlag: true,
    },
    {
      id: "scene_g_assess",
      type: "witness_assessment",
      title: "The Clerk",
      next: "scene_g_verdict",
      witnessId: "wit_clerk",
    },
    {
      id: "scene_g_verdict",
      type: "verdict",
      title: "The Verdict",
      next: "scene_g_reveal",
      prompt: "Has the prosecution proven its case beyond a reasonable doubt?",
      options: [
        { id: "opt_g_guilty", label: "Guilty", suspectId: "suspect_holt", verdict: "guilty" },
        { id: "opt_g_not", label: "Not Guilty", suspectId: "suspect_holt", verdict: "not_guilty" },
      ],
    },
    {
      id: "scene_g_reveal",
      type: "reveal",
      title: "What Actually Happened",
      next: "scene_g_report",
      // WRITER (§3.1 true-culprit note): unlike Brooks, this reveal should NOT hand the player a
      // tidy alternative culprit. The lesson here is the mirror image — the standard cuts toward
      // conviction when the evidence actually clears it, and reasonable doubt is not infinite doubt.
      paragraphs: [
        "WRITER: Dana Holt committed the robbery, and the evidence proved it beyond a reasonable doubt.",
        "WRITER: the corroboration is the point — the camera, the marked bills, and the weapon each independently confirm the same account, and no tested alternative survives.",
        "WRITER: reasonable doubt is a doubt based on reason and evidence. Where none remains, the standard is met, and acquitting is as much a failure of the juror's task as convicting an innocent man.",
      ],
      mistakes: [
        "WRITER: list the weak defense theories the player may have over-weighted.",
      ],
    },
    { id: "scene_g_report", type: "dashboard", title: "Juror Report" },
  ],

  truth: {
    // Kept for cases/tools that read a fixed key, but the rubric below is what scoring uses.
    correctVerdict: [{ suspectId: "suspect_holt", verdict: "guilty" }],
    requiredContradictions: [],
    reliableEvidenceIds: ["ev_store_camera", "ev_marked_bills"],
    misleadingEvidenceIds: [],
    biasedWitnessIds: [],
    // §2.1 structured verdict. Doubt never clears its bar because the case is corroborated;
    // guilt does — so a reasoned conviction is graded correct and a reflexive acquittal is not.
    verdictRubric: {
      acquitWhen: [{ vector: "doubt_evidence", atLeast: 40 }],
      convictWhen: [{ vector: "guilt_evidence", atLeast: 25 }],
    },
  },
};
