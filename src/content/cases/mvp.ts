import type { CaseFile } from "../../types/case";

/**
 * PLACEHOLDER CASE — scaffolding, not the real script.
 *
 * It exists so the engine has something to run end-to-end before the writer delivers.
 * It is a valid vertical slice: 1 witness, 3 statements, 2 real contradictions, a truth
 * key. The writer replaces the content wholesale; the *shape* is the thing to preserve.
 *
 * IDs are forever (docs/DATA_MODEL.md): snake_case, type-prefixed.
 */
export const mvpCase: CaseFile = {
  id: "case_mvp",
  title: "The 9 PM Departure",
  synopsis:
    "A break-in at the Aldern Building. The prosecution says Dana Reyes left the lobby at 9 PM, " +
    "minutes after the alarm. The defense says she was long gone. You are the juror-in-training: " +
    "decide what the evidence actually supports.",

  suspects: [
    {
      id: "suspect_reyes",
      name: "Dana Reyes",
      portrait: "portraits/suspect_reyes",
      description: "Night-shift contractor with lobby access. No prior record.",
    },
  ],

  witnesses: [
    {
      id: "wit_calloway",
      name: "Martin Calloway",
      portrait: "portraits/wit_calloway",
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
        "The lobby camera shows Dana Reyes exiting through the north doors at 8:15 PM. " +
        "The timestamp is machine-generated and matches the building's alarm log.",
      imageAsset: "evidence/lobby_footage",
      tags: ["timeline", "alibi"],
      reliability: 90,
    },
    {
      id: "ev_calloway_statement",
      name: "Calloway's Written Statement",
      type: "witness_statement",
      summary: "Calloway's signed account, given three days after the incident.",
      detail:
        "\"I saw her leave at 9 PM. I'm certain of the time because I checked my watch.\" " +
        "Signed three days later — after the local paper had already printed the 9 PM alarm time.",
      tags: ["testimony"],
      reliability: 30,
    },
    {
      id: "ev_contract_dispute",
      name: "Contract Award Letter",
      type: "court_document",
      summary: "The building awarded Reyes the contract Calloway had bid for.",
      detail:
        "Records show Calloway bid for the same maintenance contract and lost it to Reyes " +
        "six weeks before the break-in.",
      tags: ["bias", "motive"],
      reliability: 85,
    },
    {
      id: "ev_timeline_gap",
      name: "Timeline Gap",
      type: "police_report",
      summary: "45 unaccounted minutes between Reyes leaving and the alarm.",
      detail:
        "If Reyes left at 8:15 PM and the alarm tripped at 9:00 PM, no one places her in the " +
        "building at the time of the break-in.",
      tags: ["timeline"],
      reliability: 80,
    },
  ],

  testimonies: [
    {
      id: "test_calloway",
      witnessId: "wit_calloway",
      statements: [
        {
          id: "stmt_saw_at_9pm",
          text: "I saw the defendant leave the building at exactly 9 PM.",
          pressResponse: "I checked my watch — it was 9 PM on the dot.",
          contradictedByEvidenceIds: ["ev_lobby_footage"],
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_reyes", delta: -20 },
            { kind: "addNote", text: "Time of departure contradicted by lobby footage (8:15 PM)." },
            { kind: "unlockEvidence", evidenceId: "ev_timeline_gap" },
          ],
          onWrongPresent: [{ kind: "adjustConfidence", target: "suspect_reyes", delta: 5 }],
          biasFlagCorrect: false,
        },
        {
          id: "stmt_certain_of_time",
          text: "I have no reason to be wrong about her. I barely know the woman.",
          pressResponse: "We've never had dealings. I'd have no cause to invent anything.",
          contradictedByEvidenceIds: ["ev_contract_dispute"],
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_reyes", delta: -15 },
            { kind: "addNote", text: "Calloway lost a contract to Reyes — he is not disinterested." },
          ],
          onWrongPresent: [{ kind: "adjustConfidence", target: "suspect_reyes", delta: 5 }],
          biasFlagCorrect: true,
        },
        {
          id: "stmt_alarm_heard",
          text: "The alarm went off just after she walked out. I heard it myself.",
          pressResponse: "It was seconds later. Maybe a minute.",
          contradictedByEvidenceIds: [],
          onContradiction: [],
          biasFlagCorrect: false,
        },
      ],
    },
  ],

  scenes: [
    {
      id: "scene_opening",
      type: "courtroom",
      speakerId: "suspect_reyes",
      lines: [
        "The court is called to order.",
        "Dana Reyes stands accused of breaking into the Aldern Building at 9 PM.",
        "You are a juror-in-training. Weigh what the evidence supports — not what it suggests.",
      ],
      next: "scene_evidence",
    },
    {
      id: "scene_evidence",
      type: "evidence_review",
      prompt: "Review the evidence entered into the record before the witness takes the stand.",
      evidenceIds: ["ev_lobby_footage", "ev_calloway_statement", "ev_contract_dispute"],
      next: "scene_cross_calloway",
    },
    {
      id: "scene_cross_calloway",
      type: "cross_examination",
      testimonyId: "test_calloway",
      allowBiasFlag: true,
      allowCredibilityRating: true,
      next: "scene_deliberation",
    },
    {
      id: "scene_deliberation",
      type: "deliberation",
      mode: "scripted", // 'ai' is Phase 3 — the game must be complete without it.
      scriptedLines: [
        "JUROR 2: The footage says 8:15. He says 9. One of them is a machine.",
        "JUROR 5: He seemed so sure of himself, though.",
        "JUROR 2: He also lost a contract to her. That's not nothing.",
      ],
      prompt: "The jurors argue over the eyewitness's reliability and the footage timestamp.",
      next: "scene_verdict",
    },
    {
      id: "scene_verdict",
      type: "verdict",
      options: [
        { id: "v_guilty", label: "Guilty", suspectId: "suspect_reyes", verdict: "guilty" },
        { id: "v_not_guilty", label: "Not Guilty", suspectId: "suspect_reyes", verdict: "not_guilty" },
      ],
      next: "scene_dashboard",
    },
    { id: "scene_dashboard", type: "dashboard" },
  ],

  startSceneId: "scene_opening",

  // The answer key. Never rendered, never sent to the AI worker.
  truth: {
    correctVerdict: [{ suspectId: "suspect_reyes", verdict: "not_guilty" }],
    requiredContradictions: ["stmt_saw_at_9pm", "stmt_certain_of_time"],
    reliableEvidenceIds: ["ev_lobby_footage", "ev_contract_dispute"],
    misleadingEvidenceIds: ["ev_calloway_statement"],
    biasedWitnessIds: ["wit_calloway"],
  },
};
