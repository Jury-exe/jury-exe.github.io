import type { CaseFile } from "../../types/case";

/**
 * ENGINE FIXTURE — not the game. The real case is `./brooks.ts`, which is what main.tsx
 * loads.
 *
 * This is the smallest case that still exercises every moving part: one contradiction, one
 * jury question, one graded choice, one verdict, one truth key. Keep it valid. When the
 * contract in types/case.ts changes, this is the file that tells you what the change costs
 * a content author — and, once a test runner exists, the fixture the reducer tests run on.
 */
export const mvpCase: CaseFile = {
  id: "case_mvp",
  title: "The 9 PM Departure",
  charge: "Burglary",
  synopsis:
    "A break-in at the Aldern Building. The prosecution says Dana Reyes left the lobby at 9 PM, " +
    "minutes after the alarm. The footage says 8:15.",

  cast: [{ id: "char_judge", name: "Judge Amara Fell", role: "presiding", side: "bench" }],

  jurors: [
    {
      id: "juror_one",
      name: "Juror 1",
      seat: 1,
      leaning: "undecided",
      acquitThreshold: 55,
      acquitLine: "The tape says 8:15. I'm not convicting on a memory.",
      convictLine: "Someone was in that lobby, and only one person had a key.",
    },
  ],

  suspects: [
    {
      id: "suspect_reyes",
      name: "Dana Reyes",
      description: "Night-shift contractor with lobby access. No prior record.",
    },
  ],

  witnesses: [
    {
      id: "wit_calloway",
      name: "Martin Calloway",
      role: "eyewitness",
      bio: "Building resident. Says he saw the defendant leave the night of the break-in.",
      baselineCredibility: 35,
      biasNotes: "Was passed over for the contract Reyes won. Motive to misremember.",
    },
  ],

  evidence: [
    {
      id: "ev_lobby_footage",
      name: "Lobby Security Footage",
      type: "security_footage",
      summary: "Timestamped footage of the lobby doors on the night of the break-in.",
      detail:
        "The lobby camera shows Dana Reyes exiting through the north doors at 8:15 PM. The " +
        "timestamp is machine-generated and matches the building's alarm log.",
      tags: ["timeline", "alibi"],
      reliability: 90,
    },
  ],

  timeline: [
    { id: "tl_0815", time: "8:15 PM", text: "The footage shows Reyes leaving the lobby.", source: "record" },
  ],

  testimonies: [
    {
      id: "test_calloway",
      witnessId: "wit_calloway",
      statements: [
        {
          id: "stmt_calloway_time",
          text: "I saw her leave at 9 PM. I checked my watch.",
          pressResponse: "It was around nine. I'm sure of it.",
          contradictedByEvidenceIds: ["ev_lobby_footage"],
          biasFlagCorrect: true,
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_reyes", delta: -20 },
            { kind: "unlockTimeline", entryId: "tl_0815" },
            { kind: "addNote", text: "The camera puts her outside 45 minutes before the alarm." },
          ],
          onWrongPresent: [],
        },
      ],
    },
  ],

  startSceneId: "scene_open",

  scenes: [
    {
      id: "scene_open",
      type: "courtroom",
      title: "The Courtroom",
      next: "scene_review",
      lines: [{ speakerId: "char_judge", text: "The prosecution carries the burden. Proceed." }],
    },
    {
      id: "scene_review",
      type: "evidence_review",
      title: "Evidence Locker",
      next: "scene_cross",
      requireAll: true,
      prompt: "Open the exhibit.",
      evidenceIds: ["ev_lobby_footage"],
    },
    {
      id: "scene_cross",
      type: "cross_examination",
      title: "Transcript Review",
      next: "scene_verdict",
      testimonyId: "test_calloway",
      allowBiasFlag: true,
      allowCredibilityRating: true,
    },
    {
      id: "scene_verdict",
      type: "verdict",
      title: "The Verdict",
      next: "scene_report",
      prompt: "Has the prosecution proven its case beyond a reasonable doubt?",
      options: [
        { id: "opt_guilty", label: "Guilty", suspectId: "suspect_reyes", verdict: "guilty" },
        { id: "opt_not", label: "Not Guilty", suspectId: "suspect_reyes", verdict: "not_guilty" },
      ],
    },
    { id: "scene_report", type: "dashboard", title: "Juror Report" },
  ],

  truth: {
    correctVerdict: [{ suspectId: "suspect_reyes", verdict: "not_guilty" }],
    requiredContradictions: ["stmt_calloway_time"],
    reliableEvidenceIds: ["ev_lobby_footage"],
    misleadingEvidenceIds: [],
    biasedWitnessIds: ["wit_calloway"],
  },
};
