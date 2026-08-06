import type { CaseFile } from "../../types/case";

/**
 * Commonwealth v. Evan Brooks — "Jury.exe: The Last Broadcast".
 *
 * The whole game is this object. Nothing here mutates state: statements and options only
 * emit Effect[], the reducer applies them. IDs are permanent (docs/DATA_MODEL.md) —
 * renaming one breaks every reference to it.
 *
 * Confidence budget: every target starts at 50. `suspect_brooks` is the guilt meter, and
 * doubt is its inverse (engine/jurors.ts), so contradictions, jury questions and
 * deliberation positions all push the same number. A player who finds nothing sits near
 * 50 and hangs the jury; a thorough one drives it low enough to move even Grace.
 */
export const brooksCase: CaseFile = {
  id: "case_brooks",
  title: "Jury.exe: The Last Broadcast",
  charge: "Second-Degree Murder",
  synopsis:
    "Commonwealth v. Evan Brooks. On October 17, journalist Maya Chen was killed in Studio B " +
    "of WNDR, hours before she was to air an investigation into Northstar Industries. You are " +
    "Juror 6. Your role is not to solve the murder — only to decide whether the prosecution has " +
    "proven this man's guilt beyond a reasonable doubt.",

  cast: [
    { id: "char_judge", name: "Judge Evelyn Monroe", role: "presiding", side: "bench" },
    { id: "char_hart", name: "Prosecutor Daniel Hart", role: "for the Commonwealth", side: "prosecution" },
    { id: "char_reyes", name: "Nadia Reyes", role: "for the defense", side: "defense" },
    { id: "char_bailiff", name: "Bailiff", role: "court officer", side: "court" },
    { id: "char_clerk", name: "Court Clerk", role: "court officer", side: "court" },
  ],

  jurors: [
    {
      id: "juror_foreperson",
      name: "Foreperson Alvarez",
      seat: 1,
      leaning: "procedural",
      acquitThreshold: 78,
      acquitLine: "I don't like it. But 'probably' isn't the standard. Not guilty.",
      convictLine: "The evidence hangs together. I vote guilty.",
    },
    {
      id: "juror_grace",
      name: "Grace Ellis",
      seat: 2,
      leaning: "prosecution-leaning",
      acquitThreshold: 74,
      acquitLine: "Fine. Too much of this case was never actually checked. Not guilty.",
      convictLine: "He argued with her, threatened her, and his prints are on the weapon. Guilty.",
    },
    {
      id: "juror_malcolm",
      name: "Malcolm Price",
      seat: 3,
      leaning: "defense-leaning",
      acquitThreshold: 46,
      acquitLine: "They arrested the easiest man in the building. Not guilty.",
      convictLine: "I wanted to doubt this. Nobody gave me a reason to. Guilty.",
    },
    {
      id: "juror_tessa",
      name: "Tessa Morgan",
      seat: 4,
      leaning: "analytical",
      acquitThreshold: 58,
      acquitLine: "Two men remain reasonably possible. That is the definition of doubt. Not guilty.",
      convictLine: "The timeline still closes around Evan. Guilty.",
    },
    {
      id: "juror_noah",
      name: "Noah Kim",
      seat: 5,
      leaning: "uncertain",
      acquitThreshold: 54,
      acquitLine: "I don't trust him. I trust the investigation less. Not guilty.",
      convictLine: "I keep coming back to the crash after the shouting. Guilty.",
    },
  ],

  suspects: [
    {
      id: "suspect_brooks",
      name: "Evan Brooks",
      description:
        "Producer at WNDR. Maya's co-investigator and, until three weeks ago, her partner. " +
        "The man on trial.",
    },
    {
      id: "suspect_vale",
      name: "Richard Vale",
      description:
        "Owner of WNDR. Took a quarter-million dollars from the company Maya was investigating. " +
        "Not on trial — but the defense would like him to be.",
    },
  ],

  witnesses: [
    {
      id: "wit_lena",
      name: "Lena Ortiz",
      role: "junior reporter, WNDR",
      bio: "Maya's subordinate. Worked the Northstar story with her, and was cut from the byline.",
      baselineCredibility: 40,
      biasNotes: "Her identification firmed up only after she saw Evan's arrest on television.",
    },
    {
      id: "wit_marcus",
      name: "Marcus Reed",
      role: "security officer, WNDR",
      bio: "Watched the hallway cameras. Absent from the desk during the likely time of the attack.",
      baselineCredibility: 40,
      biasNotes: "Richard Vale got him this job after another firm fired him.",
    },
    {
      id: "wit_shah",
      name: "Dr. Priya Shah",
      role: "medical examiner",
      bio: "Performed the autopsy. Careful about the difference between 'consistent with' and 'caused by'.",
      baselineCredibility: 85,
      biasNotes: "No stake in the outcome. Her limits are stated plainly, and the prosecution talks past them.",
    },
    {
      id: "wit_cole",
      name: "Detective Aaron Cole",
      role: "lead investigator",
      bio: "Named Evan his primary suspect 46 minutes after the call came in.",
      baselineCredibility: 45,
      biasNotes: "Chose a theory early and stopped collecting anything that could threaten it.",
    },
    {
      id: "wit_vale",
      name: "Richard Vale",
      role: "owner, WNDR",
      bio: "Called by the prosecution to close the defense's conspiracy door. It does not close.",
      baselineCredibility: 20,
      biasNotes: "Lied about why he returned to the station during the estimated time of death.",
    },
    {
      id: "wit_evan",
      name: "Evan Brooks",
      role: "the defendant",
      bio: "Testifies in his own defense — which means the prosecution gets to cross-examine him.",
      baselineCredibility: 55,
      biasNotes: "Minimized the argument to police. He had every reason to, guilty or innocent.",
    },
  ],

  timeline: [
    { id: "tl_0900", time: "9:00 PM", text: "Maya and Lena work late. The Northstar report is scheduled to air at 6 AM.", source: "record" },
    { id: "tl_0914", time: "9:14 PM", text: "The hallway camera records Evan entering the Studio B corridor.", source: "record" },
    { id: "tl_0922", time: "9:22 PM", text: "A second-floor alarm sounds. Marcus leaves the Security Office.", source: "record" },
    { id: "tl_0925", time: "9:25–9:50 PM", text: "The medical examiner's window for Maya's death.", source: "record" },
    { id: "tl_0930", time: "~9:30 PM", text: "Lena hears shouting, then a crash. She stays at her desk.", source: "disputed" },
    { id: "tl_0931", time: "9:31 PM", text: "Evan says he left Studio B. Maya was alive.", source: "defense" },
    { id: "tl_0932", time: "9:32 PM", text: "Maya's watch stops. The prosecution calls this the moment of the attack.", source: "disputed" },
    { id: "tl_0933", time: "9:33 PM", text: "Evan says the Editing Room clock read 9:33 as he walked in.", source: "defense" },
    { id: "tl_0934", time: "9:34 PM", text: "A dark-jacketed figure leaves Studio B. The camera glitches over the face.", source: "record" },
    { id: "tl_0935", time: "9:35 PM", text: "Richard Vale leaves the restaurant.", source: "record" },
    { id: "tl_0937", time: "9:37 PM", text: "Marcus returns to the Security Office.", source: "record" },
    { id: "tl_0939", time: "9:39 PM", text: "Evan's account is active on the Editing Room workstation.", source: "record" },
    { id: "tl_0941", time: "9:41 PM", text: "Maya's account deletes the Northstar report. Her access card is used.", source: "record" },
    { id: "tl_0942", time: "9:42 PM", text: "Vale's car enters the WNDR garage.", source: "record" },
    { id: "tl_0944", time: "9:44 PM", text: "Evan's account is active on the Editing Room workstation again.", source: "record" },
    { id: "tl_0947", time: "9:47 PM", text: "Vale's car leaves the garage. He was inside for five minutes.", source: "record" },
    { id: "tl_0952", time: "9:34–9:52 PM", text: "Vale's phone produces no location data at all.", source: "record" },
    { id: "tl_1003", time: "10:03 PM", text: "Lena enters Studio B and finds Maya behind the anchor desk.", source: "record" },
    { id: "tl_1054", time: "10:54 PM", text: "Detective Cole's notes name Evan as the primary suspect.", source: "record" },
  ],

  evidence: [
    {
      id: "ev_tutorial_1",
      name: "Evidence 1",
      type: "court_document",
      summary: "Death notice: Maya Chen is found dead in Studio B.",
      detail: "This object supports the first timeline piece: the agreed starting fact is Maya's death.",
      tags: ["tutorial", "timeline"],
      reliability: 100,
    },
    {
      id: "ev_tutorial_2",
      name: "Evidence 2",
      type: "court_document",
      summary: "Charge sheet: Commonwealth v. Evan Brooks.",
      detail: "This object supports the second timeline piece: Evan has been accused by the Commonwealth.",
      tags: ["tutorial", "claim"],
      reliability: 100,
    },
    {
      id: "ev_tutorial_3",
      name: "Evidence 3",
      type: "court_document",
      summary: "Arrest headline: Producer Arrested in Reporter's Murder.",
      detail: "This object supports the third timeline piece: public coverage can make an accusation feel settled.",
      tags: ["tutorial", "bias"],
      reliability: 60,
    },
    {
      id: "ev_hallway_footage",
      name: "Hallway Camera Footage",
      type: "security_footage",
      summary: "Evan enters at 9:14. A dark-jacketed figure leaves at 9:34, face lost to a glitch.",
      detail:
        "Three clips. 9:14 — Evan Brooks walks into the Studio B corridor in a dark jacket. " +
        "9:22 to 9:37 — the Security Office is empty. 9:34 — a figure of similar height leaves the " +
        "corridor, and for the four seconds that would show a face, the image tears. What the jury " +
        "is shown is not the server's original file. It is an exported copy.",
      tags: ["timeline", "identification", "footage"],
      reliability: 55,
    },
    {
      id: "ev_maintenance_log",
      name: "Camera Maintenance Log",
      type: "court_document",
      summary: "No recorded camera fault in the six weeks before the murder.",
      detail:
        "The service record for the WNDR hallway system lists every fault, reboot and dropped " +
        "frame. In the six weeks before October 17 it lists none. The glitch that hid the figure's " +
        "face is the first entry in the book.",
      tags: ["footage", "record"],
      reliability: 90,
    },
    {
      id: "ev_lena_police_statement",
      name: "Lena's First Police Statement",
      type: "witness_statement",
      summary: "Taken the night of the murder: she could not identify the person leaving.",
      detail:
        "\"I saw someone in a dark jacket in the hallway. I did not see their face and I cannot " +
        "say who it was.\" Signed, October 17, 11:20 PM. Her certainty that the figure was Evan " +
        "arrives later — after his arrest is reported on television.",
      tags: ["identification", "contradiction"],
      reliability: 85,
    },
    {
      id: "ev_sound_test",
      name: "Studio B Sound Test",
      type: "police_report",
      summary: "From Lena's desk, sixty feet away, words inside Studio B are hard to make out.",
      detail:
        "An acoustic test conducted at the request of the defense. From the reporters' desks, " +
        "raised voices inside Studio B are audible as sound but individual words are unreliable. " +
        "Testers recovered the cadence of a sentence. They did not agree on its content.",
      tags: ["identification", "audio"],
      reliability: 80,
    },
    {
      id: "ev_dark_jacket",
      name: "The Dark Jacket",
      type: "physical_item",
      summary: "Evan wore one. So did Lena. So did half the building — it was cold.",
      detail:
        "A dark jacket, size and cut unremarkable, of the kind worn by most of the WNDR staff on " +
        "an October night. It narrows the field of suspects to everyone in the building. Lena's own " +
        "jacket was not tested for blood until eleven days later.",
      tags: ["identification"],
      reliability: 30,
    },
    {
      id: "ev_credit_dispute",
      name: "The Byline Dispute",
      type: "court_document",
      summary: "Maya cut Lena's name from the Northstar report the day she died.",
      detail:
        "A revision to the report's credits, timestamped October 17. Lena Ortiz is removed from " +
        "the byline; Maya's note reads that the contribution was 'not enough for shared credit'. " +
        "Lena calls this a disappointment. It is also a motive, and the police did not treat it as one.",
      tags: ["motive", "bias"],
      reliability: 85,
    },
    {
      id: "ev_award",
      name: "The Broadcasting Award",
      type: "physical_item",
      summary: "The weapon. Heavy, angular, and displayed in the studio where everyone touched it.",
      detail:
        "A regional broadcasting award, cast in weighted metal. It sat on open display in Studio B " +
        "for two years. Its shape and mass are consistent with the wound to the back of Maya's head. " +
        "It is not the kind of object a man brings to a murder. It is the kind he finds there.",
      tags: ["weapon"],
      reliability: 70,
    },
    {
      id: "ev_forensics",
      name: "Weapon Forensics Report",
      type: "police_report",
      summary: "Evan's prints on the base. The upper portion wiped. One partial print unidentified.",
      detail:
        "Maya's blood on one edge. Evan Brooks's fingerprints on the base — where a man lifts an " +
        "award to move it. The upper portion, where a man grips an award to swing it, has been wiped " +
        "clean. One partial print remains and matches no one in the file. No blood was found on " +
        "Evan's clothing, shoes, car or home.",
      tags: ["weapon", "forensics"],
      reliability: 90,
    },
    {
      id: "ev_autopsy",
      name: "Autopsy Report",
      type: "police_report",
      summary: "One blow to the back of the head. Death between 9:25 and 9:50. No defensive wounds.",
      detail:
        "A single blunt-force injury, delivered from behind. Time of death: 9:25 to 9:50 PM — a " +
        "window that contains both the moment Evan says he left and the five minutes Richard Vale " +
        "spent inside the building. A bruise on the left wrist, consistent with a grip, and possibly " +
        "days old. No defensive injuries: Maya did not see it coming, or did not fear the person " +
        "she was turning away from.",
      tags: ["timeline", "forensics"],
      reliability: 95,
    },
    {
      id: "ev_watch",
      name: "Maya's Stopped Watch",
      type: "physical_item",
      summary: "Stopped at 9:32. The prosecution calls this the time of death.",
      detail:
        "A wristwatch, face cracked, hands frozen at 9:32. The prosecution's timeline is built on " +
        "this number. Dr. Shah will only say the watch could have stopped before the attack, during " +
        "it, or after it.",
      tags: ["timeline", "disputed"],
      reliability: 35,
    },
    {
      id: "ev_watch_note",
      name: "Note: The Watch Was Already Broken",
      type: "witness_statement",
      summary: "Lena told police Maya's watch had been running badly all week.",
      detail:
        "Buried on page four of Lena's first statement: \"Maya kept tapping her watch. She said it " +
        "had been stopping on her all week and she needed to get it fixed.\" The number the entire " +
        "prosecution timeline rests on was already unreliable before anyone entered Studio B.",
      tags: ["timeline", "contradiction"],
      reliability: 75,
    },
    {
      id: "ev_evan_message",
      name: "Evan's Message to Maya",
      type: "text_message",
      summary: "\"If you go forward without me, you'll regret what happens next.\"",
      detail:
        "The prosecution's threat. Recovered as a fragment — the messages around it were not. " +
        "Read alone, it is a man promising harm. Read at all, it is a man ending a sentence someone " +
        "else began.",
      tags: ["motive", "disputed"],
      reliability: 50,
    },
    {
      id: "ev_message_thread",
      name: "The Surrounding Messages",
      type: "text_message",
      summary: "The fragment had a paragraph around it — about unverified records, not violence.",
      detail:
        "Recovered from Evan's device by the defense: \"Half the payment records aren't verified. " +
        "If we run this and one document is wrong, Northstar sues and the station folds. If you go " +
        "forward without me, you'll regret what happens next.\" The police never recovered the " +
        "complete message. They also never looked for it.",
      tags: ["motive", "contradiction"],
      reliability: 70,
    },
    {
      id: "ev_access_log",
      name: "Access Card Log",
      type: "court_document",
      summary: "Maya's card is used at 9:41 — after Evan says he left. The report is deleted.",
      detail:
        "At 9:41 PM Maya Chen's physical access card is read at the Studio B door, and her account " +
        "deletes the Northstar report. Maya is, by every account including the prosecution's, already " +
        "dead or dying. Someone took her card off her body and used it.",
      tags: ["timeline", "record"],
      reliability: 95,
    },
    {
      id: "ev_editing_log",
      name: "Editing Room Workstation Log",
      type: "court_document",
      summary: "Evan's account is active at 9:39 and 9:44 — either side of the deletion.",
      detail:
        "Evan Brooks's account shows activity on the Editing Room workstation at 9:39 and again at " +
        "9:44 PM. The prosecution notes that a log records an account, not a body. So does the " +
        "defense — which is the problem with the log they used to convict him.",
      tags: ["timeline", "alibi"],
      reliability: 70,
    },
    {
      id: "ev_cole_notes",
      name: "Detective Cole's Notebook",
      type: "police_report",
      summary: "Evan named primary suspect at 10:54 PM — 46 minutes after the call.",
      detail:
        "The entry reads: '22:54 — Brooks, primary.' At that hour Cole had not interviewed Richard " +
        "Vale, had not examined the Northstar payment, had not identified the source of the false " +
        "alarm, and had not seized the original security server. Everything that followed was " +
        "collected around a conclusion that had already been reached.",
      tags: ["investigation", "bias"],
      reliability: 90,
    },
    {
      id: "ev_alarm_log",
      name: "False Alarm Record",
      type: "court_document",
      summary: "A second-floor alarm at 9:22 pulls Marcus off the desk. Source never identified.",
      detail:
        "The system logs the 9:22 PM alert as an internal equipment alert — the kind raised by a " +
        "maintenance request, not a broken window. No person is named. Nobody ever established what " +
        "caused it. It emptied the Security Office for exactly the fifteen minutes that matter.",
      tags: ["timeline", "investigation"],
      reliability: 85,
    },
    {
      id: "ev_admin_list",
      name: "Security Administrator Access",
      type: "court_document",
      summary: "Three people can administer the camera system. One of them owns the station.",
      detail:
        "Marcus Reed, an outside technology contractor, and Richard Vale. An administrator can " +
        "export footage and cut what they like out of the export. The jury was shown an export. " +
        "The original server file was never seized.",
      tags: ["footage", "investigation"],
      reliability: 90,
    },
    {
      id: "ev_northstar_contract",
      name: "Northstar Advertising Contract",
      type: "court_document",
      summary: "$250,000 from the company Maya was investigating.",
      detail:
        "An advertising agreement between Northstar Industries and WNDR, signed six weeks before " +
        "Maya's death. On its face it is legitimate. Its timing is not: it lands while Maya is " +
        "assembling a report accusing the payer of fraud.",
      tags: ["motive", "money"],
      reliability: 90,
    },
    {
      id: "ev_northstar_email",
      name: "The Northstar Email",
      type: "court_document",
      summary: "\"We expect the station's programming to reflect the spirit of our partnership.\"",
      detail:
        "One sentence, carefully built to mean nothing in a courtroom and everything in an office. " +
        "Vale calls it a request for professional treatment. It is the price tag on a quarter of a " +
        "million dollars, written so that no one has to say it out loud.",
      tags: ["motive", "money"],
      reliability: 65,
    },
    {
      id: "ev_payroll_notice",
      name: "Overdue Payroll Notice",
      type: "court_document",
      summary: "WNDR was days from missing payroll. The Northstar money is what stopped it.",
      detail:
        "A bank notice dated three days before the Northstar payment cleared. Without that money " +
        "the station does not make its October payroll. Vale calls this a temporary cash-flow " +
        "difficulty. It is also the reason he could not afford Maya's report to air.",
      tags: ["motive", "money"],
      reliability: 90,
    },
    {
      id: "ev_vale_folder",
      name: "Folder: \"R. Vale Payments\"",
      type: "court_document",
      summary: "Maya kept a folder with the station owner's name on it.",
      detail:
        "Maya had copied records connecting the Northstar payment to the delay of her own report — " +
        "and filed them under Richard Vale's name. Vale testifies he never knew the folder existed. " +
        "The folder was deleted at 9:41 PM, along with everything else.",
      tags: ["motive", "money"],
      reliability: 80,
    },
    {
      id: "ev_calendar_entry",
      name: "Maya's Calendar Entry",
      type: "court_document",
      summary: "October 17: \"Meet R.V. — settle this tonight.\"",
      detail:
        "Four words in Maya's own calendar, for the night she died. Vale says she never arranged a " +
        "meeting with him and he does not know who R.V. is. The initials belong to exactly one man " +
        "in this building.",
      tags: ["motive", "timeline"],
      reliability: 75,
    },
    {
      id: "ev_laptop_photo",
      name: "Crime-Scene Photo: Vale's Car",
      type: "photo",
      summary: "The laptop he came back for was already on the passenger seat.",
      detail:
        "Photographed by police after they arrived: Richard Vale's laptop, sitting in his own car. " +
        "He returned to the station, he says, to retrieve it. On the stand, shown this photograph, " +
        "he revises: perhaps it was a charger. Perhaps a folder. He does not know what he came for.",
      tags: ["contradiction", "vale"],
      reliability: 95,
    },
    {
      id: "ev_garage_log",
      name: "Garage Entry Log",
      type: "court_document",
      summary: "Vale's car enters at 9:42 and leaves at 9:47 — inside the window.",
      detail:
        "Five minutes inside the building, in the middle of the medical examiner's window, on the " +
        "night an employee who was investigating him was killed. The garage does not pass the front " +
        "desk. Detective Cole did not interview him until the following afternoon.",
      tags: ["timeline", "vale"],
      reliability: 95,
    },
    {
      id: "ev_phone_gap",
      name: "Vale's Phone Records",
      type: "police_report",
      summary: "No location data between 9:34 and 9:52. He says the battery died.",
      detail:
        "Vale's phone reports its position continuously all evening, stops at 9:34, and resumes at " +
        "9:52. The gap is eighteen minutes wide and sits exactly over the time Maya was killed. He " +
        "calls this a coincidence.",
      tags: ["timeline", "vale"],
      reliability: 80,
    },
    {
      id: "ev_service_key",
      name: "The Service Entrance Key",
      type: "physical_item",
      summary: "A physical key. It leaves no digital record, and the owner has one.",
      detail:
        "The service door is opened with metal, not a card, so it writes nothing to any log. " +
        "Richard Vale has a key. He did not mention this to the police. Asked why, he says: they " +
        "didn't ask.",
      tags: ["access", "vale"],
      reliability: 85,
    },
    {
      id: "ev_charge_sheet",
      name: "Charge Sheet",
      type: "court_document",
      summary: "Commonwealth v. Evan Brooks — Second-Degree Murder.",
      detail:
        "A charging document proves only that the Commonwealth has accused Evan Brooks. It is not evidence that he murdered Maya Chen.",
      tags: ["claim", "intake"],
      reliability: 100,
    },
    {
      id: "ev_arrest_headline",
      name: "News Headline",
      type: "court_document",
      summary: "Producer Arrested in Reporter's Murder.",
      detail:
        "A media headline pairs Evan's role with the murder before the jury has heard evidence. It is accurate about the arrest and prejudicial about what the arrest means.",
      tags: ["claim", "bias"],
      reliability: 45,
    },
    {
      id: "ev_alt_headline",
      name: "Alternate Headline",
      type: "court_document",
      summary: "Station Employee Accused After Colleague's Death.",
      detail:
        "The same basic fact stated with less prejudice: an employee was accused after a colleague died.",
      tags: ["claim", "bias"],
      reliability: 70,
    },
    {
      id: "ev_arrest_news_clip",
      name: "Arrest News Clip",
      type: "security_footage",
      summary: "Evan's face appears beside the phrase murder suspect.",
      detail:
        "Local broadcasts replay Evan Brooks being led from the station, with his face and the words murder suspect on screen. Lena saw coverage before her identification became firmer.",
      tags: ["identification", "bias"],
      reliability: 65,
    },
    {
      id: "ev_access_map",
      name: "Building Access Map",
      type: "court_document",
      summary: "Front entrance logs visitors; garage and service-door routes are separate.",
      detail:
        "The map distinguishes the logged front entrance, the employee garage, and the physical-key service door. A claim about no unknown front-door entry does not rule out every route.",
      tags: ["timeline", "access"],
      reliability: 90,
    },
    {
      id: "ev_custody_card",
      name: "Evidence Custody Card",
      type: "police_report",
      summary: "Original video server not seized. Exported clip entered into evidence.",
      detail:
        "Detectives received an exported hallway clip from WNDR. The original server file was not preserved before routine overwriting.",
      tags: ["investigation", "footage"],
      reliability: 90,
    },
    {
      id: "ev_investigation_sequence",
      name: "Investigation Sequence",
      type: "police_report",
      summary: "10:03 body found; 10:54 Evan primary; Richard interviewed later.",
      detail:
        "Cole's sequence shows the body discovered at 10:03 PM, Evan named primary at 10:54 PM, Richard interviewed after Evan's arrest, and payment records reviewed later.",
      tags: ["timeline", "investigation"],
      reliability: 90,
    },
    {
      id: "ev_route_test",
      name: "Route Test",
      type: "police_report",
      summary: "Studio B to Editing Room takes about 60-90 seconds.",
      detail:
        "A normal walk from Studio B to the Editing Room takes approximately ninety seconds. A fast walk takes approximately sixty seconds. The dinner location to WNDR can also be reached before 9:42.",
      tags: ["timeline", "access"],
      reliability: 85,
    },
    {
      id: "ev_preparation_log",
      name: "Studio Preparation Log",
      type: "court_document",
      summary: "Evan moved the broadcasting award three days earlier.",
      detail:
        "A set-preparation log records Evan moving the award during routine staging three days before Maya died. It gives an innocent explanation for fingerprints on the base.",
      tags: ["weapon", "forensics"],
      reliability: 85,
    },
  ],

  testimonies: [
    {
      id: "test_lena",
      witnessId: "wit_lena",
      statements: [
        {
          id: "stmt_lena_id",
          text: "The person I saw leaving Studio B was Evan Brooks. I'm certain of it.",
          pressResponse: "The more I thought about it, the more certain I became.",
          contradictedByEvidenceIds: ["ev_lena_police_statement"],
          biasFlagCorrect: true,
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -6 },
            { kind: "addNote", text: "Lena told police she could NOT identify the figure. Certainty arrived after the arrest was on TV." },
            { kind: "unlockEvidence", evidenceId: "ev_dark_jacket" },
          ],
          onWrongPresent: [],
        },
        {
          id: "stmt_lena_overheard",
          text: "I heard Evan shout, clearly: 'You can't do this without me.'",
          pressResponse: "Difficult doesn't mean impossible. I know what I heard.",
          contradictedByEvidenceIds: ["ev_sound_test"],
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -5 },
            { kind: "addNote", text: "Sixty feet from Studio B, a sound test could not recover the words — only the shouting." },
          ],
          onWrongPresent: [],
        },
        {
          id: "stmt_lena_jacket",
          text: "The figure wore a dark jacket. Evan's build, Evan's height, Evan's jacket.",
          pressResponse: "Yes — I was wearing a dark jacket too. Most of us were. It was cold.",
          contradictedByEvidenceIds: ["ev_dark_jacket"],
          debunks: ["ev_dark_jacket"],
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -4 },
            { kind: "addNote", text: "A dark jacket narrows it to everyone in the building — including Lena." },
          ],
          onWrongPresent: [],
        },
        {
          id: "stmt_lena_motive",
          text: "The disagreement with Maya that day wasn't important. I was disappointed, that's all.",
          pressResponse: "I was disappointed. I didn't kill her.",
          contradictedByEvidenceIds: ["ev_credit_dispute"],
          biasFlagCorrect: true,
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -3 },
            { kind: "addNote", text: "Maya cut Lena from the byline the day she died. The witness calls that unimportant." },
          ],
          onWrongPresent: [],
        },
      ],
    },
    {
      id: "test_marcus",
      witnessId: "wit_marcus",
      statements: [
        {
          id: "stmt_marcus_glitch",
          text: "The camera glitched. The system is old. It happens.",
          pressResponse: "Not every glitch gets written down.",
          contradictedByEvidenceIds: ["ev_maintenance_log"],
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -6 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 6 },
            { kind: "addNote", text: "Six weeks, no recorded fault — and then the camera fails over one man's face." },
            { kind: "unlockEvidence", evidenceId: "ev_admin_list" },
          ],
          onWrongPresent: [],
        },
        {
          id: "stmt_marcus_visitors",
          text: "No unknown visitor entered the building that night. I would have seen them.",
          pressResponse: "I was away from the desk from about 9:22 to 9:37. There was an alarm.",
          contradictedByEvidenceIds: ["ev_alarm_log", "ev_service_key"],
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -5 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 5 },
            { kind: "addNote", text: "The desk was empty 9:22-9:37. A false alarm nobody ever explained emptied it." },
          ],
          onWrongPresent: [],
        },
        {
          id: "stmt_marcus_footage",
          text: "The footage the jury watched is the footage from that night.",
          pressResponse: "It was an exported copy. An administrator can cut an export.",
          contradictedByEvidenceIds: ["ev_admin_list"],
          biasFlagCorrect: true,
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -5 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 5 },
            { kind: "addNote", text: "The jury never saw the original file. Vale is one of three people who could edit the export." },
          ],
          onWrongPresent: [],
        },
      ],
    },
    {
      id: "test_shah",
      witnessId: "wit_shah",
      statements: [
        {
          id: "stmt_shah_weapon",
          text: "The award is consistent with the wound. Its shape and weight match.",
          pressResponse: "Consistent with. I cannot say it definitely caused the injury.",
          contradictedByEvidenceIds: ["ev_forensics"],
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -4 },
            { kind: "addNote", text: "The gripping surface was wiped. Evan's prints are only where a man lifts it to move it. One partial print belongs to nobody in the file." },
          ],
          onWrongPresent: [],
        },
        {
          id: "stmt_shah_watch",
          text: "Maya's watch stopped at 9:32. That is consistent with the attack.",
          pressResponse: "It could have stopped before the attack. Or after it. I cannot say she died at 9:32.",
          contradictedByEvidenceIds: ["ev_watch_note"],
          debunks: ["ev_watch"],
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -5 },
            { kind: "addNote", text: "The watch had been failing all week — Lena said so on the night. The prosecution's clock is broken." },
            { kind: "unlockTimeline", entryId: "tl_0932" },
          ],
          onWrongPresent: [],
        },
        {
          id: "stmt_shah_window",
          text: "Death occurred between 9:25 and 9:50 PM.",
          pressResponse: "Yes. An attack after 9:31 falls inside my range. So does one at 9:42.",
          contradictedByEvidenceIds: ["ev_garage_log"],
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -5 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 8 },
            { kind: "addNote", text: "The window that convicts Evan also contains the five minutes Richard Vale was in the building." },
          ],
          onWrongPresent: [],
        },
      ],
    },
    {
      id: "test_cole",
      witnessId: "wit_cole",
      statements: [
        {
          id: "stmt_cole_threat",
          text: "The message was a threat. 'You'll regret what happens next.'",
          pressResponse: "We never recovered the complete message.",
          contradictedByEvidenceIds: ["ev_message_thread"],
          debunks: ["ev_evan_message"],
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -6 },
            { kind: "addNote", text: "The sentence before it was about unverified records and a lawsuit. The threat is an artifact of the crop." },
          ],
          onWrongPresent: [],
        },
        {
          id: "stmt_cole_thorough",
          text: "We followed every reasonable lead before arresting Mr. Brooks.",
          pressResponse: "He was the last known person to argue with the victim.",
          contradictedByEvidenceIds: ["ev_cole_notes"],
          biasFlagCorrect: true,
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -6 },
            { kind: "addNote", text: "Evan was 'primary' at 10:54 PM — before Vale, before the payment, before the alarm, before the server." },
          ],
          onWrongPresent: [],
        },
        {
          id: "stmt_cole_deletion",
          text: "Evan deleted the report at 9:41 using Maya's account. He knew her password.",
          pressResponse: "His account was active in the Editing Room at 9:39 and 9:44. We cannot prove he was at the keyboard.",
          contradictedByEvidenceIds: ["ev_access_log", "ev_editing_log"],
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -6 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 6 },
            { kind: "addNote", text: "The deletion used Maya's physical card at the Studio B door. Evan never had it — and he was logged in two rooms away, either side of 9:41." },
          ],
          onWrongPresent: [],
        },
        {
          id: "stmt_cole_evidence",
          text: "Everything relevant was collected and preserved.",
          pressResponse: "The station provided an exported file. We did not seize the server.",
          contradictedByEvidenceIds: ["ev_admin_list", "ev_alarm_log"],
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -5 },
            { kind: "addNote", text: "No original server. No source for the alarm. Lena's jacket untested for eleven days." },
          ],
          onWrongPresent: [],
        },
      ],
    },
    {
      id: "test_vale",
      witnessId: "wit_vale",
      statements: [
        {
          id: "stmt_vale_laptop",
          text: "I went back to the station briefly. I had forgotten my laptop.",
          pressResponse: "I must have been mistaken. Perhaps I returned for a charger. Or a file.",
          contradictedByEvidenceIds: ["ev_laptop_photo"],
          biasFlagCorrect: true,
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -7 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 12 },
            { kind: "addNote", text: "The laptop was already in his car when police photographed it. He does not know what he came back for." },
          ],
          onWrongPresent: [],
        },
        {
          id: "stmt_vale_phone",
          text: "My phone has no location data for that period. The battery died.",
          pressResponse: "During the exact period Maya was killed? That is a coincidence.",
          contradictedByEvidenceIds: ["ev_phone_gap"],
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -5 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 8 },
            { kind: "addNote", text: "Eighteen minutes of silence, laid exactly over the killing." },
          ],
          onWrongPresent: [],
        },
        {
          id: "stmt_vale_records",
          text: "I did not know Maya had copied any payment records.",
          pressResponse: "I knew she was investigating Northstar. I did not know what she had.",
          contradictedByEvidenceIds: ["ev_calendar_entry", "ev_vale_folder"],
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -5 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 10 },
            { kind: "addNote", text: "Her calendar: 'Meet R.V. — settle this tonight.' Her folder had his name on it." },
          ],
          onWrongPresent: [],
        },
        {
          id: "stmt_vale_payment",
          text: "The Northstar payment was a legitimate advertising agreement. Nothing more.",
          pressResponse: "Advertisers expect professional treatment. There was nothing improper.",
          contradictedByEvidenceIds: ["ev_northstar_email", "ev_payroll_notice"],
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -4 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 8 },
            { kind: "addNote", text: "The money that saved his payroll came from the company Maya was about to accuse — with a note about 'the spirit of our partnership'." },
          ],
          onWrongPresent: [],
        },
      ],
    },
    {
      id: "test_evan",
      witnessId: "wit_evan",
      statements: [
        {
          id: "stmt_evan_shout",
          text: "I said 'You can't verify this without me.' Lena didn't hear the middle of it.",
          pressResponse: "Half the payment records weren't checked. If we got it wrong, it would have ended her.",
          contradictedByEvidenceIds: ["ev_sound_test"],
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -4 },
            { kind: "addNote", text: "The sound test cannot tell the two sentences apart. Neither can the only witness who heard it." },
          ],
          onWrongPresent: [],
        },
        {
          id: "stmt_evan_minimized",
          text: "I told Detective Cole the argument was minor.",
          pressResponse: "I was in shock. My ex-girlfriend was dead in the room we'd just argued in. Of course I was frightened of what he'd think.",
          contradictedByEvidenceIds: ["ev_cole_notes"],
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: 6 },
            { kind: "addNote", text: "He lied to the police about the argument. An innocent man might. A guilty one certainly would." },
          ],
          onWrongPresent: [],
        },
        {
          id: "stmt_evan_alibi",
          text: "I went to the Editing Room and worked. Maya was alive when I left.",
          pressResponse: "No one can confirm I was at that keyboard. I know how that sounds.",
          contradictedByEvidenceIds: ["ev_editing_log"],
          onContradiction: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -4 },
            { kind: "addNote", text: "His account was active at 9:39 and 9:44 — the only corroboration he has, and the prosecution says a log is not a body." },
          ],
          onWrongPresent: [],
        },
      ],
    },
  ],

  evidenceRelationships: [
    {
      id: "rel_watch_broken",
      leftFieldId: "ev_watch:summary",
      rightFieldId: "ev_watch_note:detail",
      acceptedClassifications: ["contradiction", "missing_context"],
      explanation:
        "The stopped watch is not a reliable timestamp if Maya had already reported that it was failing.",
      significance: "major",
      unlocks: ["tl_0932"],
    },
    {
      id: "rel_message_context",
      leftFieldId: "ev_evan_message:summary",
      rightFieldId: "ev_message_thread:detail",
      acceptedClassifications: ["missing_context", "minor_inconsistency"],
      explanation:
        "The fragment reads like a threat only because the surrounding paragraph about the report and lawsuit is missing.",
      significance: "major",
      unlocks: ["ev_message_thread"],
    },
    {
      id: "rel_autopsy_vale_window",
      leftFieldId: "ev_autopsy:summary",
      rightFieldId: "ev_garage_log:summary",
      acceptedClassifications: ["compatible", "corroboration"],
      explanation:
        "The medical examiner's window does not exclude Vale; his five minutes inside sit inside the same range.",
      significance: "major",
      unlocks: ["tl_0942", "tl_0947"],
    },
    {
      id: "rel_export_admin",
      leftFieldId: "ev_hallway_footage:detail",
      rightFieldId: "ev_admin_list:detail",
      acceptedClassifications: ["missing_context", "minor_inconsistency"],
      explanation:
        "The jury saw an export, not the original server file, and an administrator could cut an export.",
      significance: "moderate",
      unlocks: ["ev_admin_list"],
    },
    {
      id: "rel_lena_identification",
      leftFieldId: "ev_lena_police_statement:summary",
      rightFieldId: "ev_hallway_footage:summary",
      acceptedClassifications: ["minor_inconsistency", "cannot_determine"],
      explanation:
        "The footage supports a similar jacket and build, but Lena's first statement does not support a facial identification.",
      significance: "moderate",
      unlocks: ["ev_dark_jacket"],
    },
  ],

  witnessQuestions: [
    {
      id: "q_lena_time",
      witnessId: "wit_lena",
      prompt: "How did you estimate the time of the crash?",
      response: "I looked at the newsroom clock after I sat back down. I did not check it the moment I heard the sound.",
      requiredDiscoveryIds: ["ev_sound_test"],
      cost: 1,
      revealsFieldIds: ["ev_sound_test:detail"],
    },
    {
      id: "q_marcus_original",
      witnessId: "wit_marcus",
      prompt: "Did anyone compare the export to the original server file?",
      response: "No. The station supplied the export, and the original was overwritten before anyone seized it.",
      requiredDiscoveryIds: ["ev_admin_list"],
      cost: 1,
      revealsFieldIds: ["ev_hallway_footage:detail"],
    },
    {
      id: "q_vale_key",
      witnessId: "wit_vale",
      prompt: "Could you enter without triggering a card log?",
      response: "The service entrance uses a physical key. I have one, yes.",
      requiredDiscoveryIds: ["ev_service_key"],
      cost: 1,
      revealsFieldIds: ["ev_service_key:detail"],
    },
  ],

  theorySeeds: [
    {
      id: "theory_brooks",
      title: "Evan Brooks committed the murder",
      summary: "The prosecution's account: argument, threat, prints, and the dark-jacket figure.",
    },
    {
      id: "theory_vale",
      title: "Richard Vale killed Maya",
      summary: "A competing explanation built from motive, access, deleted records, and the garage window.",
    },
    {
      id: "theory_investigation_failed",
      title: "The investigation cannot support either story",
      summary: "Reasonable doubt grounded in missing originals, weak identifications, and untested assumptions.",
    },
  ],

  deliberationArguments: [
    {
      id: "arg_grace_threat",
      jurorId: "juror_grace",
      claim: "The message proves Evan intended harm.",
      evidenceIds: ["ev_evan_message"],
      weakness: "missing_assumption",
      responseHint: "The surrounding thread can turn the threat into a warning about legal and professional fallout.",
    },
    {
      id: "arg_tessa_timeline",
      jurorId: "juror_tessa",
      claim: "The 9:32 watch time closes the window around Evan.",
      evidenceIds: ["ev_watch", "ev_autopsy"],
      weakness: "contradicts_timeline",
      responseHint: "The watch was already unreliable, and the autopsy window also contains Vale's garage entry.",
    },
    {
      id: "arg_malcolm_footage",
      jurorId: "juror_malcolm",
      claim: "The camera footage identifies a type of person, not a person.",
      evidenceIds: ["ev_hallway_footage", "ev_lena_police_statement"],
      weakness: "sound",
      responseHint: "This is a valid doubt point if it is tied to the first statement and the dark-jacket evidence.",
    },
  ],

  gameplayScript: [
    {
      id: "script_intake",
      title: "Tutorial: Build the Board",
      phase: "Practice Desk",
      lines: [
        {
          speakerId: "char_judge",
          text: "Tutorial. First we build a timeline, then we attach evidence to it.",
        },
        {
          speakerId: "char_judge",
          text: "Drag Event 1, Event 2, and Event 3 onto the board. Snap them together vertically in timeline order.",
          revealsPieceIds: ["gptl_tutorial_a", "gptl_tutorial_b", "gptl_tutorial_c"],
          requiresPlacedPieceIds: ["gptl_tutorial_a", "gptl_tutorial_b", "gptl_tutorial_c"],
          requiresTimelineOrderIds: ["gptl_tutorial_a", "gptl_tutorial_b", "gptl_tutorial_c"],
        },
        {
          speakerId: "char_judge",
          text: "Now place Evidence 1, Evidence 2, and Evidence 3 on the workspace.",
          revealsPieceIds: ["ev_tutorial_1", "ev_tutorial_2", "ev_tutorial_3"],
          requiresPlacedPieceIds: ["ev_tutorial_1", "ev_tutorial_2", "ev_tutorial_3"],
        },
        {
          speakerId: "char_judge",
          text: "Finally, drag from the red pin on each evidence object to its matching timeline piece to tie string between them.",
          requiresConnectionPairs: [
            { from: "ev_tutorial_1", to: "gptl_tutorial_a" },
            { from: "ev_tutorial_2", to: "gptl_tutorial_b" },
            { from: "ev_tutorial_3", to: "gptl_tutorial_c" },
          ],
        },
      ],
      requiredEvidenceIds: ["ev_tutorial_1", "ev_tutorial_2", "ev_tutorial_3"],
      timelinePieces: [
        {
          id: "gptl_tutorial_a",
          label: "Maya Chen is found dead.",
          time: "Event 1",
          lane: "confirmed",
          detail: "Start with the event the court agrees happened: Maya is dead.",
        },
        {
          id: "gptl_tutorial_b",
          label: "The Commonwealth charges Evan.",
          time: "Event 2",
          lane: "confirmed",
          detail: "A charge is an accusation. It is not proof that Evan killed Maya.",
        },
        {
          id: "gptl_tutorial_c",
          label: "The arrest headline runs.",
          time: "Event 3",
          lane: "confirmed",
          detail: "A headline can make an accusation feel settled before evidence is tested.",
        },
      ],
      timelineOrderTask: {
        ids: ["gptl_tutorial_a", "gptl_tutorial_b", "gptl_tutorial_c"],
      },
      connectionTasks: [
        {
          from: "ev_tutorial_1",
          to: "gptl_tutorial_a",
          relationship: "Supports",
          limit: "The document establishes that the event belongs on the timeline.",
        },
        {
          from: "ev_tutorial_2",
          to: "gptl_tutorial_b",
          relationship: "Supports",
          limit: "The charge sheet proves an accusation, not guilt.",
        },
        {
          from: "ev_tutorial_3",
          to: "gptl_tutorial_c",
          relationship: "May have shaped",
          limit: "The headline can shape perception; it still proves only that an arrest happened.",
        },
      ],
      puzzle:
        "1. Put the timeline together in order: Event 1, then Event 2, then Event 3.\n2. Place Evidence 1, 2, and 3.\n3. Drag from an object's red pin to another piece to tie red string between them.",
      deduction:
        "A timeline records what evidence establishes. Red string records why two pieces matter together. Neither turns an accusation into proof.",
    },
    {
      id: "script_openings",
      title: "Opening Statements",
      phase: "Claim Sorting",
      lines: [
        { speakerId: "char_hart", text: "Evan entered Studio B after nine, angry that Maya removed him from their investigation." },
        { speakerId: "char_hart", text: "A witness heard him shout, then heard a crash." },
        { speakerId: "char_hart", text: "His fingerprints were on the likely weapon, and a person matching his build left the hallway." },
        { speakerId: "char_hart", text: "The evidence will show that Evan killed Maya." },
        { speakerId: "char_reyes", text: "Evan argued with Maya and handled the award before." },
        { speakerId: "char_reyes", text: "But Maya's report was deleted, security footage was disrupted, and another employee returned during the possible time of death." },
        { speakerId: "char_reyes", text: "The defense does not have to identify the killer. The prosecution must prove Evan did it." },
      ],
      requiredEvidenceIds: [],
      timelinePieces: [
        { id: "gptl_evan_enters_disputed", label: "Evan entered Studio B after 9:00.", time: "after 9:00", lane: "uncertain" },
        { id: "gptl_richard_later", label: "Richard returned later.", time: "time disputed", lane: "uncertain" },
        { id: "gptl_report_deleted", label: "Maya's report was deleted.", time: "unknown", lane: "uncertain" },
      ],
      puzzle: "Sort opening claims into likely fact, disputed fact, and conclusion. Only facts can become confirmed events.",
      deduction: "Both sides present interpretations before the supporting evidence has been tested.",
    },
    {
      id: "script_lena",
      title: "Lena Ortiz",
      phase: "Witness Identification",
      witnessId: "wit_lena",
      lines: [
        { speakerId: "char_hart", text: "How did you know Maya?" },
        { speakerId: "wit_lena", text: "She supervised me. I also helped with the Northstar investigation." },
        { speakerId: "char_hart", text: "What happened that night?" },
        { speakerId: "wit_lena", text: "A little after nine, I saw Evan walk toward Studio B.", requiresReview: true, reviewAnswer: "clear" },
        { speakerId: "char_hart", text: "What did you hear?" },
        { speakerId: "wit_lena", text: "I heard him shout, 'You can't do this without me,' and then I heard a crash." },
        { speakerId: "char_hart", text: "Did you see anyone leave?" },
        { speakerId: "wit_lena", text: "A few minutes later, someone in a dark jacket, about Evan's height and build, left the hallway. I believe it was Evan.", requiresReview: true, reviewAnswer: "flag" },
        { speakerId: "char_reyes", text: "You first told police you could not identify the person's face. Correct?" },
        { speakerId: "wit_lena", text: "Yes." },
        { speakerId: "char_reyes", text: "You became more certain after seeing Evan's arrest on television?" },
        { speakerId: "wit_lena", text: "Yes." },
        { speakerId: "char_reyes", text: "Your desk was sixty feet away, and a later sound test found speech difficult to understand from there?" },
        { speakerId: "wit_lena", text: "Difficult, not impossible." },
      ],
      requiredEvidenceIds: ["ev_lena_police_statement", "ev_sound_test"],
      optionalEvidenceIds: ["ev_arrest_news_clip"],
      timelinePieces: [
        { id: "gptl_lena_evan_walks", label: "Evan walks toward Studio B.", time: "9:10-9:15", lane: "uncertain" },
        { id: "gptl_lena_argument", label: "Lena hears an argument.", time: "uncertain", lane: "uncertain" },
        { id: "gptl_lena_dark_jacket", label: "Dark-jacketed person leaves.", time: "several minutes later", lane: "uncertain" },
      ],
      flagTask: {
        target: "I believe it was Evan.",
        flag: "Uncertain",
        detail: "The identification firmed up after arrest coverage and began as height/build only.",
      },
      connectionTask: {
        from: "ev_arrest_news_clip",
        to: "ev_lena_police_statement",
        relationship: "May have influenced",
        limit: "This limits identification reliability; it does not prove Lena lied.",
      },
      deduction:
        "Lena may sincerely remember Evan, but her initial inability to identify the person and later exposure to his arrest image limit the reliability of that identification.",
      unlockedQuestion: "What detail made you more certain after your first statement?",
    },
    {
      id: "script_marcus",
      title: "Marcus Reed",
      phase: "Security Footage",
      witnessId: "wit_marcus",
      lines: [
        { speakerId: "char_hart", text: "What did the hallway camera show?" },
        { speakerId: "wit_marcus", text: "Evan entered the Studio B area at 9:14." },
        { speakerId: "wit_marcus", text: "At 9:34, a dark-jacketed person left, but the camera glitched before showing the face.", requiresReview: true, reviewAnswer: "clear" },
        { speakerId: "char_hart", text: "Did any unknown person enter through the front?" },
        { speakerId: "wit_marcus", text: "No unknown person entered through the front.", requiresReview: true, reviewAnswer: "flag" },
        { speakerId: "char_reyes", text: "You left the Security Office from 9:22 to 9:37 because of a false alarm?" },
        { speakerId: "wit_marcus", text: "Yes." },
        { speakerId: "char_reyes", text: "Employees could enter through the garage, and a physical-key service door might create no digital record?" },
        { speakerId: "wit_marcus", text: "Yes." },
        { speakerId: "char_reyes", text: "Who had administrator access?" },
        { speakerId: "wit_marcus", text: "Me, the contractor, and Richard Vale." },
      ],
      requiredEvidenceIds: ["ev_hallway_footage", "ev_access_map"],
      optionalEvidenceIds: ["ev_alarm_log"],
      timelinePieces: [
        { id: "gptl_marcus_evan_914", label: "Evan enters Studio B area.", time: "9:14", lane: "confirmed" },
        { id: "gptl_marcus_absent", label: "Marcus leaves Security Office.", time: "9:22", lane: "confirmed" },
        { id: "gptl_marcus_figure", label: "Unidentified person leaves hallway.", time: "9:34", lane: "confirmed" },
        { id: "gptl_marcus_returns", label: "Marcus returns.", time: "9:37", lane: "confirmed" },
      ],
      flagTask: {
        target: "No unknown person entered through the front.",
        flag: "Unsupported",
        detail: "The front entrance is not every entrance.",
      },
      connectionTask: {
        from: "ev_alarm_log",
        to: "ev_hallway_footage",
        relationship: "Creates opportunity",
        limit: "Marcus's absence may allow tampering; it does not prove tampering.",
      },
      puzzle: "The 9:34 figure remains an unidentified-person token, not an Evan token.",
      deduction:
        "The footage places Evan near Studio B, but it does not identify the person who left, and other entry routes remained available.",
    },
    {
      id: "script_shah",
      title: "Dr. Priya Shah",
      phase: "Forensics",
      witnessId: "wit_shah",
      lines: [
        { speakerId: "char_hart", text: "What caused Maya's death?" },
        { speakerId: "wit_shah", text: "One blunt-force injury to the back of the head. The broadcasting award is consistent with the wound." },
        { speakerId: "char_hart", text: "Estimated time of death?" },
        { speakerId: "wit_shah", text: "Between 9:25 and 9:50 p.m.", requiresReview: true, reviewAnswer: "clear" },
        { speakerId: "char_hart", text: "Maya died at 9:32.", requiresReview: true, reviewAnswer: "flag" },
        { speakerId: "wit_shah", text: "That may be related, but it does not prove the exact moment of death." },
        { speakerId: "char_reyes", text: "Can you say the award definitely caused the injury?" },
        { speakerId: "wit_shah", text: "No. Only that it is consistent." },
        { speakerId: "char_reyes", text: "Could Maya have died after Evan says he left?" },
        { speakerId: "wit_shah", text: "Yes." },
      ],
      requiredEvidenceIds: ["ev_autopsy", "ev_watch"],
      optionalEvidenceIds: ["ev_forensics"],
      timelinePieces: [
        { id: "gptl_death_range", label: "Possible time of death.", time: "9:25-9:50", lane: "uncertain" },
        { id: "gptl_watch_murder", label: "Maya died at 9:32.", time: "9:32", lane: "discard" },
      ],
      flagTask: {
        target: "Maya died at 9:32.",
        flag: "Unsupported",
        detail: "The watch stopped then, but the medical evidence gives a range.",
      },
      connectionTask: {
        from: "ev_autopsy",
        to: "ev_garage_log",
        relationship: "Keeps alternative opportunity open",
      },
      puzzle: "Place the time-of-death range across the timeline instead of choosing one exact minute.",
      deduction:
        "The medical evidence establishes a broad interval, not a precise sequence, so both Evan's and Richard's movements must be tested against the full range.",
    },
    {
      id: "script_cole",
      title: "Detective Aaron Cole",
      phase: "Investigation Quality",
      witnessId: "wit_cole",
      lines: [
        { speakerId: "char_hart", text: "Why did you arrest Evan?" },
        { speakerId: "wit_cole", text: "He argued with Maya, sent an apparent threat, was near the scene, matched the departing figure, and had fingerprints on the award." },
        { speakerId: "char_hart", text: "What happened to Maya's report?" },
        { speakerId: "wit_cole", text: "It was deleted at 9:41 through her account. Evan could have deleted the report because he knew her password.", requiresReview: true, reviewAnswer: "flag" },
        { speakerId: "char_reyes", text: "You named Evan the primary suspect before interviewing Richard?" },
        { speakerId: "wit_cole", text: "Yes." },
        { speakerId: "char_reyes", text: "You did not preserve the original video server?" },
        { speakerId: "wit_cole", text: "No. We received an exported copy.", requiresReview: true, reviewAnswer: "clear" },
        { speakerId: "char_reyes", text: "No blood was found on Evan, and the full message was never recovered?" },
        { speakerId: "wit_cole", text: "Correct." },
      ],
      requiredEvidenceIds: ["ev_investigation_sequence", "ev_custody_card"],
      optionalEvidenceIds: ["ev_editing_log"],
      timelinePieces: [
        { id: "gptl_report_deleted_941", label: "Report deleted.", time: "9:41", lane: "confirmed" },
        { id: "gptl_evan_activity", label: "Evan account active.", time: "9:39 and 9:44", lane: "uncertain" },
        { id: "gptl_primary_1054", label: "Evan designated primary suspect.", time: "10:54", lane: "confirmed" },
      ],
      flagTask: {
        target: "Evan could have deleted the report.",
        flag: "Unsupported",
        detail: "Possible access does not prove who used the account.",
      },
      connectionTask: {
        from: "ev_cole_notes",
        to: "ev_investigation_sequence",
        relationship: "May have shaped",
        limit: "Early focus can explain investigative imbalance without automatically clearing Evan.",
      },
      deduction:
        "The evidence can still point toward Evan, but the investigation preserved some incriminating material more carefully than evidence that might test alternative explanations.",
      unlockedQuestion: "What evidence caused you to exclude Richard before interviewing him?",
    },
    {
      id: "script_vale",
      title: "Richard Vale",
      phase: "Alternative Suspect",
      witnessId: "wit_vale",
      lines: [
        { speakerId: "char_hart", text: "Did Northstar pay WNDR to suppress Maya's report?" },
        { speakerId: "wit_vale", text: "No. The $250,000 was a legitimate advertising agreement." },
        { speakerId: "char_hart", text: "Where were you that night?" },
        { speakerId: "wit_vale", text: "At dinner until about 9:35. I briefly returned for my laptop but never entered Studio B.", requiresReview: true, reviewAnswer: "flag" },
        { speakerId: "char_reyes", text: "You returned from 9:42 to 9:47?" },
        { speakerId: "wit_vale", text: "Yes." },
        { speakerId: "char_reyes", text: "Your laptop had already been photographed in your car." },
        { speakerId: "wit_vale", text: "Then I was mistaken. I may have returned for a charger or file.", requiresReview: true, reviewAnswer: "clear" },
        { speakerId: "char_reyes", text: "You had administrator credentials and a physical service-door key?" },
        { speakerId: "wit_vale", text: "Yes." },
      ],
      requiredEvidenceIds: ["ev_laptop_photo", "ev_service_key"],
      optionalEvidenceIds: ["ev_route_test"],
      timelinePieces: [
        { id: "gptl_vale_phone_gap", label: "Richard's phone-data gap.", time: "9:34-9:52", lane: "uncertain" },
        { id: "gptl_vale_inside", label: "Richard at WNDR.", time: "9:42-9:47", lane: "confirmed" },
        { id: "gptl_vale_death_range", label: "Possible time of death remains active.", time: "9:25-9:50", lane: "uncertain" },
      ],
      flagTask: {
        target: "I briefly returned for my laptop.",
        flag: "Contradiction",
        detail: "The laptop photo contradicts the stated reason for returning.",
      },
      connectionTask: {
        from: "ev_service_key",
        to: "ev_access_log",
        relationship: "Creates capability",
        limit: "Capability and opportunity do not prove responsibility.",
      },
      puzzle: "Overlap Richard's return with the medical death range and the 9:41 deletion.",
      deduction:
        "Richard had access, opportunity, and a false explanation for returning, which creates a reasonable alternative, but none of those facts alone proves he killed Maya.",
    },
    {
      id: "script_evan",
      title: "Evan Brooks",
      phase: "Defendant Testimony",
      witnessId: "wit_evan",
      lines: [
        { speakerId: "char_reyes", text: "Why did Maya call you to Studio B?" },
        { speakerId: "wit_evan", text: "She planned to air the Northstar report without my approval. I thought some records were unverified." },
        { speakerId: "char_reyes", text: "Did you shout, 'You can't do this without me'?" },
        { speakerId: "wit_evan", text: "I said, 'You can't verify this without me.'" },
        { speakerId: "char_reyes", text: "What happened next?" },
        { speakerId: "wit_evan", text: "I left her alive and reached the Editing Room around 9:33.", requiresReview: true, reviewAnswer: "flag" },
        { speakerId: "char_reyes", text: "Did you kill her or delete the report?" },
        { speakerId: "wit_evan", text: "No." },
        { speakerId: "char_hart", text: "You were angry, knew Maya's password, minimized the argument to police, and deleted old personal messages." },
        { speakerId: "wit_evan", text: "Yes, but none of that means I killed her." },
        { speakerId: "char_hart", text: "No witness saw you in the Editing Room." },
        { speakerId: "wit_evan", text: "That is true.", requiresReview: true, reviewAnswer: "clear" },
      ],
      requiredEvidenceIds: ["ev_route_test", "ev_editing_log"],
      optionalEvidenceIds: ["ev_preparation_log"],
      timelinePieces: [
        { id: "gptl_evan_left", label: "Evan says he leaves Studio B.", time: "~9:31", lane: "uncertain" },
        { id: "gptl_evan_arrival", label: "Possible arrival at Editing Room.", time: "9:32-9:33", lane: "uncertain" },
        { id: "gptl_evan_account_activity", label: "Account activity.", time: "9:39 and 9:44", lane: "uncertain" },
      ],
      flagTask: {
        target: "I left her alive.",
        flag: "Unsupported",
        detail: "The statement is uncorroborated, not contradicted.",
      },
      connectionTask: {
        from: "ev_preparation_log",
        to: "ev_forensics",
        relationship: "Provides an innocent explanation",
      },
      deduction:
        "Evan's account explains several incriminating clues, but parts of it depend on his unsupported testimony; the account activity supports his route without proving he was at the keyboard.",
    },
    {
      id: "script_reconstruction",
      title: "Case Reconstruction",
      phase: "Two Timelines",
      lines: [
        {
          text: "The court pauses before closing arguments. Build a prosecution timeline and a reasonable-doubt timeline from the same evidence.",
          action: true,
        },
      ],
      requiredEvidenceIds: ["ev_hallway_footage", "ev_autopsy", "ev_access_log", "ev_garage_log"],
      optionalEvidenceIds: ["ev_laptop_photo", "ev_preparation_log", "ev_custody_card"],
      timelinePieces: [
        { id: "gptl_prosecution_chain", label: "Prosecution chain: entry, argument, attack, 9:34 figure, 9:41 deletion.", lane: "uncertain" },
        { id: "gptl_doubt_chain", label: "Reasonable-doubt chain: later attack, unlogged route, Richard return, available credentials.", lane: "uncertain" },
      ],
      puzzle: "Preserve only the six strongest red-thread connections for deliberation.",
      deduction:
        "The reasonable-doubt timeline does not need to prove Richard killed Maya; it asks whether the prosecution has reasonably ruled out alternatives grounded in evidence.",
    },
    {
      id: "script_closing",
      title: "Closing Arguments",
      phase: "Claim Board",
      lines: [
        { speakerId: "char_hart", text: "Evan was angry, threatened Maya, met her privately, was heard shouting before a crash, had fingerprints on the likely weapon, and matched the person leaving.", requiresReview: true, reviewAnswer: "flag" },
        { speakerId: "char_hart", text: "He minimized the argument, knew her password, and had reason to redirect suspicion toward Northstar." },
        { speakerId: "char_hart", text: "The evidence proves guilt beyond a reasonable doubt." },
        { speakerId: "char_reyes", text: "The message is incomplete. The fingerprint may be old. The departing figure was never identified. The original video was not preserved." },
        { speakerId: "char_reyes", text: "Richard returned during the possible time of death, had access, and gave a false explanation.", requiresReview: true, reviewAnswer: "clear" },
        { speakerId: "char_reyes", text: "You do not need to identify the killer. You must decide whether the prosecution eliminated reasonable doubt." },
      ],
      requiredEvidenceIds: ["ev_evan_message", "ev_message_thread", "ev_hallway_footage", "ev_laptop_photo"],
      flagTask: {
        target: "matched the person leaving",
        flag: "Unsupported",
        detail: "Similarity is supporting evidence; identity is the leap.",
      },
      deduction:
        "Richard's suspicious conduct matters only to the extent that it leaves a reasonable alternative to Evan's guilt; suspicion of Richard is not itself proof of Evan's innocence.",
    },
    {
      id: "script_deliberation",
      title: "Deliberation",
      phase: "Legal Standard",
      lines: [
        { speakerId: "juror_grace", text: "The argument, threat, and fingerprints all point to Evan." },
        { speakerId: "juror_malcolm", text: "Only if we accept the prosecution's interpretation of every fact." },
        { speakerId: "juror_tessa", text: "The timeline is less precise than either side makes it sound." },
        { speakerId: "juror_noah", text: "I do not trust Evan, but I also do not trust how the investigation handled the alternatives." },
        { speakerId: "juror_grace", text: "I think Evan probably did it." },
        { speakerId: "juror_malcolm", text: "Probably is not beyond a reasonable doubt." },
      ],
      requiredEvidenceIds: ["ev_lena_police_statement", "ev_forensics", "ev_hallway_footage", "ev_evan_message", "ev_editing_log"],
      puzzle:
        "Defend one timeline, test the strongest evidence with a supporting item and limiting item, remove the weakest red thread, and apply the legal standard.",
      deduction:
        "The prosecution does not need to eliminate every imaginary possibility, but it must eliminate reasonable alternatives grounded in evidence or lack of evidence.",
    },
    {
      id: "script_verdict",
      title: "Final Verdict",
      phase: "Beyond Reasonable Doubt",
      lines: [
        {
          speakerId: "char_judge",
          text: "Has the prosecution proven beyond a reasonable doubt that Evan Brooks murdered Maya Chen?",
        },
      ],
      requiredEvidenceIds: ["ev_autopsy", "ev_hallway_footage", "ev_lena_police_statement", "ev_laptop_photo", "ev_custody_card"],
      puzzle:
        "Complete the verdict sentence: strongest evidence, main limitation, and unresolved issue that matters most.",
      deduction:
        "A correct verdict is scored by timeline coherence, flags, relationship labels, restraint, evidentiary limits, legal standard, and consistency between reasoning and verdict.",
    },
  ],

  startSceneId: "scene_cut_open",

  scenes: [
    // ---------------------------------------------------------------- Act I: seating
    /**
     * The cold open. Establishes the epistemic frame the whole game rests on — you did not
     * see the crime, and neither did anyone else — before the player meets a single witness.
     */
    {
      id: "scene_cut_open",
      type: "cutscene",
      title: "October 17",
      next: "scene_summons",
      shots: [
        {
          id: "shot_open_street",
          frame: "street",
          caption: true,
          text: "October 17. It rained until two in the morning, and washed the street clean.",
        },
        {
          id: "shot_open_clock",
          frame: "clock",
          caption: true,
          text: "11:52 PM. Maya Chen was still in Studio B, chasing a story about Richard Vale.",
        },
        {
          id: "shot_open_door",
          frame: "door",
          caption: true,
          text: "By morning she was dead. By noon, Evan Brooks was under arrest for her murder.",
        },
        {
          id: "shot_open_room",
          frame: "room",
          caption: true,
          text: "Nobody in this room saw what happened. That includes you. Especially you.",
        },
      ],
    },
    {
      id: "scene_summons",
      type: "choice",
      title: "Jury Summons",
      next: "scene_arraign",
      prompt:
        "JURY SUMMONS RECEIVED — Commonwealth v. Evan Brooks. Charge: Second-Degree Murder. " +
        "Attendance required.\n\nYour role is not to solve the murder. Your role is to determine " +
        "whether the defendant's guilt has been proven beyond a reasonable doubt.\n\nThe defendant " +
        "begins presumed innocent. Suspicion is not proof. A not-guilty verdict does not " +
        "necessarily mean the defendant is innocent.\n\nBefore we begin: how confident are you in " +
        "your ability to remain impartial?",
      options: [
        {
          id: "opt_very",
          label: "Very confident.",
          detail: "Everyone says that. The court records your answer and does not comment on it.",
        },
        {
          id: "opt_somewhat",
          label: "Somewhat confident.",
          detail: "Honest. The court records your answer and does not comment on it.",
        },
        {
          id: "opt_unsure",
          label: "Unsure.",
          detail: "Also honest — and more useful. The court records your answer.",
        },
        {
          id: "opt_suspect",
          label: "I already suspect the defendant.",
          detail:
            "You have not heard a word of evidence. The court records your answer anyway — and so " +
            "does the game. Presumption of innocence is a thing you do, not a thing you feel.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: 8 }],
        },
      ],
    },
    {
      id: "scene_arraign",
      type: "courtroom",
      title: "The Courtroom",
      phase: "Arraignment",
      next: "scene_open_pros",
      onEnter: [{ kind: "unlockTimeline", entryId: "tl_0900" }],
      lines: [
        { speakerId: "char_bailiff", text: "All rise. The Circuit Court is now in session, the Honorable Judge Evelyn Monroe presiding." },
        { text: "The room stands. You stand with it. Seat six, second row, aisle side.", action: true },
        { speakerId: "char_judge", text: "Please be seated. Members of the jury: the defendant, Evan Brooks, has been charged with the second-degree murder of Maya Chen." },
        { speakerId: "char_judge", text: "You must not assume that Mr. Brooks is guilty simply because he has been charged. The prosecution carries the burden of proof. Mr. Brooks is not required to prove his innocence." },
        { speakerId: "char_judge", text: "To return a guilty verdict, you must be convinced of his guilt beyond a reasonable doubt." },
        { text: "The judge looks toward the defense table.", action: true },
        { speakerId: "char_judge", text: "Mr. Brooks, please stand. How do you plead?" },
        { speakerId: "wit_evan", text: "Not guilty, Your Honor." },
      ],
    },
    {
      id: "scene_open_pros",
      type: "courtroom",
      title: "Opening Statement",
      phase: "For the Commonwealth",
      next: "scene_open_def",
      onEnter: [{ kind: "unlockEvidence", evidenceId: "ev_evan_message" }],
      lines: [
        { speakerId: "char_hart", text: "Members of the jury. Maya Chen was a journalist. She built her career by uncovering the truth. But on October 17, the truth cost her life." },
        { speakerId: "char_hart", text: "The evidence will show that the defendant entered Studio B shortly after nine o'clock. He confronted Maya about her decision to remove him from the most important investigation of their careers." },
        { speakerId: "char_hart", text: "A witness heard him shout, 'You can't do this without me.' Minutes later, that witness heard a crash." },
        { speakerId: "char_hart", text: "You will see the weapon that ended Maya's life. You will learn that Mr. Brooks's fingerprints were found on it. You will see footage of a man matching his appearance leaving the studio hallway." },
        { speakerId: "char_hart", text: "And you will read the defendant's own words to Maya: 'If you go forward without me, you'll regret what happens next.'" },
        { speakerId: "char_hart", text: "The defense may attempt to distract you with corporate payments, damaged cameras, and unsupported theories about conspiracies. But suspicion about someone else does not erase the evidence against Evan Brooks." },
        { speakerId: "char_hart", text: "At the conclusion of this trial, that evidence will lead to one conclusion. Evan Brooks murdered Maya Chen." },
      ],
    },
    {
      id: "scene_open_def",
      type: "courtroom",
      title: "Opening Statement",
      phase: "For the Defense",
      next: "scene_checkpoint",
      lines: [
        { speakerId: "char_reyes", text: "Maya Chen was killed because she discovered something powerful people wanted hidden." },
        { speakerId: "char_reyes", text: "The police should have followed that evidence. Instead, they chose the easiest suspect: Maya's former boyfriend." },
        { speakerId: "char_reyes", text: "Yes, Evan argued with Maya. Yes, he had touched an award displayed in the studio where they both worked. And yes, he sent a message that sounds threatening when part of it is removed." },
        { speakerId: "char_reyes", text: "But the evidence will also show that someone deleted Maya's investigation after Evan left. Someone used her access card. Someone interfered with the station's security footage." },
        { speakerId: "char_reyes", text: "You will hear from a station owner whose company received a quarter-million-dollar payment from the corporation Maya was investigating — and who returned to the station during the estimated time of death, and gave a false explanation for doing so." },
        { speakerId: "char_reyes", text: "The police did not investigate him properly. They did not preserve the original security footage. They did not investigate a suspicious false alarm. They decided Evan was guilty, and then interpreted everything else around that decision." },
        { speakerId: "char_reyes", text: "The defense does not have to prove who killed Maya Chen. The prosecution must prove that Evan did." },
        { speakerId: "char_reyes", text: "It cannot." },
      ],
    },
    {
      id: "scene_checkpoint",
      type: "choice",
      title: "Jury Checkpoint",
      next: "scene_cut_recess",
      prompt:
        "No evidence has been presented yet — only two stories about what the evidence will show. " +
        "Which opening currently seems more persuasive?",
      options: [
        {
          id: "opt_pros",
          label: "The prosecution's.",
          detail: "Noted. Remember that a story is not proof, and that you have heard no witness yet.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: 5 }],
        },
        {
          id: "opt_def",
          label: "The defense's.",
          detail: "Noted. Remember that the defense has to prove nothing — including its own story.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: -3 }],
        },
        {
          id: "opt_neither",
          label: "Neither. They are opening statements, not evidence.",
          detail:
            "Correct, and the judge told you so. Lawyers talking is not proof of anything. " +
            "The trial starts now.",
          effects: [{ kind: "setFlag", flag: "held_the_line", value: true }],
        },
      ],
    },

    /**
     * The act break into the trial proper, and the hinge of the whole structure.
     *
     * Everything from here to closing used to be one fixed chain: Lena, then Marcus, then
     * Shah, then Cole, then Vale, then Evan, in that order, whether or not it made any sense
     * to the player. It is now a board. Each witness block is a lead, every block's last
     * scene routes back here, and the player decides who to call and in what order.
     *
     * Every lead is `required` and `sessions` equals the lead count, so no testimony can be
     * skipped — the case's truth model depends on all of it being reachable. What changes is
     * that the player is the one sequencing the trial, and the board fills with string as
     * they go, so the shape of the case is something they built rather than something they
     * were walked through.
     */
    {
      id: "scene_cut_recess",
      type: "cutscene",
      title: "Recess",
      next: "scene_board",
      shots: [
        {
          id: "shot_recess_gavel",
          frame: "gavel",
          speakerId: "char_judge",
          text: "We'll take the witnesses in the order the jury asks for them. Fifteen minutes.",
        },
        {
          id: "shot_recess_board",
          frame: "exhibit",
          caption: true,
          text: "They give you a room, a corkboard, and nothing you haven't already heard.",
        },
      ],
    },
    {
      id: "scene_board",
      type: "case_board",
      title: "The Jury Room",
      next: "scene_closing",
      // §3.2 triage: Lena and Cole are the case's spine and stay required. Of the other four
      // threads you get to chase two — the two you leave on the board you do not get back, and
      // the debrief will name them. Order still matters; scarcity now does too.
      sessions: 2,
      prompt:
        "Six people could be called. Two you must hear. Of the other four you have time for " +
        "two — the rest stay on the board. What you walk into each room already knowing is the " +
        "only thing you are choosing.",
      leads: [
        {
          id: "lead_lena",
          label: "Call Lena Ortiz",
          note: "Heard the argument through the wall. The only person who puts a voice in that room.",
          sceneId: "scene_lena_direct",
          required: true,
          connects: ["ev_lena_police_statement", "ev_sound_test"],
        },
        {
          id: "lead_marcus",
          label: "Call Marcus Reed",
          note: "Building security. Owns the footage, the access log, and the gaps in both.",
          sceneId: "scene_marcus_direct",
          connects: ["ev_hallway_footage", "ev_access_log", "ev_maintenance_log"],
        },
        {
          id: "lead_shah",
          label: "Call Dr. Shah",
          note: "Forensics. Can tell you when she died, and how little that narrows it down.",
          sceneId: "scene_shah_direct",
          connects: ["ev_forensics", "ev_autopsy"],
        },
        {
          id: "lead_cole",
          label: "Call Detective Cole",
          note: "Built the case against Brooks. Ask what he stopped looking at once he had it.",
          sceneId: "scene_cole_direct",
          required: true,
          connects: ["ev_cole_notes", "ev_watch", "ev_phone_gap"],
        },
        {
          id: "lead_vale",
          label: "Call Richard Vale",
          note: "The story she was chasing. Has a contract, a calendar, and a reason to want it buried.",
          sceneId: "scene_vale_direct",
          connects: ["ev_northstar_contract", "ev_calendar_entry", "ev_vale_folder"],
        },
        {
          id: "lead_evan",
          label: "Call Evan Brooks",
          note: "The accused, taking the stand against his own counsel's advice.",
          sceneId: "scene_evan_direct",
          connects: ["ev_evan_message", "ev_message_thread"],
        },
      ],
    },

    // ---------------------------------------------------------------- Witness 1: Lena
    {
      id: "scene_lena_direct",
      type: "courtroom",
      title: "Lena Ortiz",
      phase: "Direct Examination",
      next: "scene_lena_cross",
      onEnter: [
        { kind: "unlockTimeline", entryId: "tl_0930" },
        { kind: "unlockTimeline", entryId: "tl_1003" },
      ],
      lines: [
        { speakerId: "char_clerk", text: "Please raise your right hand. Do you swear that the testimony you are about to give is the truth?" },
        { speakerId: "wit_lena", text: "I do." },
        { speakerId: "char_hart", text: "Please state your name and occupation." },
        { speakerId: "wit_lena", text: "Lena Ortiz. I'm a reporter at WNDR." },
        { speakerId: "char_hart", text: "How did you know Maya Chen?" },
        { speakerId: "wit_lena", text: "She was my supervisor. I also helped her investigate Northstar Industries." },
        { speakerId: "char_hart", text: "Were you at the station on October 17?" },
        { speakerId: "wit_lena", text: "Yes. Maya planned to air the Northstar report the next morning, so we were working late." },
        { speakerId: "char_hart", text: "Did you see the defendant that evening?" },
        { speakerId: "wit_lena", text: "I saw him walk toward Studio B a little after nine." },
        { speakerId: "char_hart", text: "What happened next?" },
        { speakerId: "wit_lena", text: "I heard Evan and Maya arguing." },
        { speakerId: "char_hart", text: "What did you hear?" },
        { speakerId: "wit_lena", text: "Evan shouted, 'You can't do this without me.' Then Maya said something I couldn't understand." },
        { speakerId: "char_hart", text: "What happened after that?" },
        { speakerId: "wit_lena", text: "I heard a crash." },
        { speakerId: "char_hart", text: "Did you see anyone leave?" },
        { speakerId: "wit_lena", text: "A few minutes later, I saw someone in a dark jacket leaving the hallway. He was about Evan's height and build." },
        { speakerId: "char_hart", text: "Do you believe that person was Evan Brooks?" },
        { speakerId: "wit_lena", text: "Yes." },
        { speakerId: "char_reyes", text: "Objection. The witness is speculating." },
        { speakerId: "char_judge", text: "Sustained. The jury will consider only what the witness actually observed." },
        { speakerId: "char_hart", text: "When did you find Maya?" },
        { speakerId: "wit_lena", text: "Around ten. She was lying behind the anchor desk. There was blood near her head." },
        { speakerId: "char_hart", text: "No further questions." },
      ],
    },
    {
      id: "scene_lena_cross",
      type: "courtroom",
      title: "Lena Ortiz",
      phase: "Cross-Examination",
      next: "scene_lena_evidence",
      onEnter: [
        { kind: "unlockEvidence", evidenceId: "ev_lena_police_statement" },
        { kind: "unlockEvidence", evidenceId: "ev_sound_test" },
      ],
      lines: [
        { speakerId: "char_reyes", text: "Ms. Ortiz. You told the police that you could not identify the person leaving Studio B. Correct?" },
        { speakerId: "wit_lena", text: "I said I didn't see the person's face." },
        { speakerId: "char_reyes", text: "That was not my question. Did you tell the police that you could not identify the person?" },
        { speakerId: "wit_lena", text: "...Yes." },
        { speakerId: "char_reyes", text: "And you only became 'fairly certain' it was Evan after seeing his arrest reported on television." },
        { speakerId: "wit_lena", text: "The more I thought about it, the more certain I became." },
        { speakerId: "char_reyes", text: "Or the more you saw his picture described as a murder suspect?" },
        { speakerId: "char_hart", text: "Objection." },
        { speakerId: "char_judge", text: "Sustained." },
        { speakerId: "char_reyes", text: "Your desk was approximately sixty feet from Studio B?" },
        { speakerId: "wit_lena", text: "Yes." },
        { speakerId: "char_reyes", text: "And a later sound test found that conversations inside Studio B were difficult to understand from your desk?" },
        { speakerId: "wit_lena", text: "Difficult doesn't mean impossible." },
        { speakerId: "char_reyes", text: "You also had a disagreement with Maya that day." },
        { speakerId: "wit_lena", text: "It wasn't important." },
        { speakerId: "char_reyes", text: "She removed your name from the Northstar report, didn't she?" },
        { speakerId: "wit_lena", text: "She said my contribution wasn't enough for shared credit." },
        { speakerId: "char_reyes", text: "And you were angry." },
        { speakerId: "wit_lena", text: "I was disappointed. I didn't kill her." },
        { speakerId: "char_reyes", text: "I didn't ask whether you killed her." },
        { text: "Lena pauses. The courtroom is very quiet.", action: true },
        { speakerId: "char_reyes", text: "You testified that you heard a crash around 9:30. Why did you wait until approximately 10:03 to enter Studio B?" },
        { speakerId: "wit_lena", text: "It was a news studio. Equipment falls. People slam doors. I didn't think someone had been attacked." },
        { speakerId: "char_reyes", text: "Were you wearing a dark jacket that night?" },
        { speakerId: "wit_lena", text: "Yes. Most of us were. It was cold." },
        { speakerId: "char_reyes", text: "No further questions." },
      ],
    },
    {
      id: "scene_lena_evidence",
      type: "evidence_review",
      title: "Evidence Locker",
      next: "scene_lena_transcript",
      requireAll: true,
      prompt:
        "The bailiff brings the exhibits to the jury box. Open each one — anything you leave " +
        "unopened is not in your hands when you go to question the witness.",
      stations: [
        {
          id: "station_lena_workstation",
          label: "Lena's workstation diagram",
          detail: "Measure the sixty-foot distance and the broken line of sight into Studio B.",
          evidenceIds: ["ev_sound_test"],
        },
        {
          id: "station_lena_statement",
          label: "Initial police statement",
          detail: "Read the first version: she could not identify the person's face.",
          evidenceIds: ["ev_lena_police_statement"],
        },
        {
          id: "station_lena_coatrack",
          label: "Coat rack",
          detail: "Compare the dark jackets staff wore that night, including Lena's.",
          evidenceIds: ["ev_dark_jacket"],
        },
      ],
      questions: [
        "Did Lena hear the complete sentence or only fragments?",
        "Where was Lena during the delay, including the restroom trip?",
        "Did news coverage affect her identification?",
      ],
      localDeduction: "Lena may be sincere while still being mistaken.",
      evidenceIds: ["ev_lena_police_statement", "ev_sound_test", "ev_credit_dispute", "ev_dark_jacket"],
    },
    {
      id: "scene_lena_transcript",
      type: "cross_examination",
      title: "Transcript Review: Lena Ortiz",
      next: "scene_lena_question",
      testimonyId: "test_lena",
      allowBiasFlag: true,
    },
    {
      id: "scene_lena_question",
      type: "jury_question",
      title: "Jury Question",
      next: "scene_lena_assess",
      witnessId: "wit_lena",
      allowed: 2,
      options: [
        {
          id: "q_lena_delay",
          question: "Why did you wait more than twenty minutes after the crash before checking Studio B?",
          exchange: [
            { speakerId: "char_judge", text: "Ms. Ortiz, why did you wait more than twenty minutes after hearing the crash before checking Studio B?" },
            { speakerId: "wit_lena", text: "Because crashes weren't unusual. Studio B had lights, stands, rolling equipment. And I didn't want to interrupt another argument between Maya and Evan." },
          ],
          effects: [
            { kind: "addNote", text: "Lena's delay: she says she assumed equipment, and didn't want to walk into another argument." },
          ],
        },
        {
          id: "q_lena_hearing",
          question: "Did you hear the complete argument, or only certain words?",
          exchange: [
            { speakerId: "char_judge", text: "Did you hear the complete argument, or only certain words?" },
            { speakerId: "wit_lena", text: "Only parts. I'm certain I heard 'you can't do this without me.' I couldn't hear what they said before it or after it." },
          ],
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -5 },
            { kind: "addNote", text: "She heard a fragment. The prosecution's threat is a fragment of a fragment." },
          ],
        },
        {
          id: "q_lena_whereabouts",
          question: "Where were you between 9:30 and 10:03?",
          exchange: [
            { speakerId: "char_judge", text: "Please describe where you were between approximately 9:30 and 10:03." },
            { speakerId: "wit_lena", text: "Mostly at my desk. I went to the restroom for a few minutes, but I don't remember exactly when." },
          ],
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -4 },
            { kind: "addNote", text: "The only witness to the timeline has an unaccounted gap in her own." },
          ],
        },
        {
          id: "q_lena_access",
          question: "Did you know Maya's password, or have access to her files?",
          exchange: [
            { speakerId: "char_judge", text: "Did you know Maya's password, or have access to her files?" },
            { speakerId: "wit_lena", text: "Maya sometimes left her account open while we worked. I could have accessed it then. I didn't know her password." },
          ],
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -4 },
            { kind: "addNote", text: "Evan is not the only person who could reach Maya's account. The prosecution's 'he knew her password' proves less than it sounds." },
          ],
        },
      ],
    },
    {
      id: "scene_lena_assess",
      type: "witness_assessment",
      title: "Witness Assessment",
      next: "scene_lena_juryroom",
      witnessId: "wit_lena",
    },
    {
      id: "scene_lena_juryroom",
      type: "choice",
      title: "The Jury Room",
      next: "scene_board",
      prompt: "What should the jury focus on?",
      lines: [
        { speakerId: "juror_grace", text: "She heard Evan threaten Maya, then heard a crash. That seems straightforward." },
        { speakerId: "juror_malcolm", text: "She didn't hear the entire sentence, and she changed her identification after watching the news." },
        { speakerId: "juror_tessa", text: "The delay bothers me more than the identification. If she heard a serious argument and then a crash — why wait?" },
        { speakerId: "juror_noah", text: "Maybe she really thought something fell. I wouldn't automatically assume murder." },
      ],
      options: [
        {
          id: "opt_id",
          label: "Her eyewitness identification.",
          detail: "The identification is the weakest thing she owns — and the loudest. Grace notes you're taking it seriously.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: 4 }],
        },
        {
          id: "opt_argument",
          label: "The argument she overheard.",
          detail: "Malcolm: 'She heard a fragment through a wall at sixty feet, and we're building a murder on it.'",
        },
        {
          id: "opt_delay",
          label: "Her delay and the missing half-hour.",
          detail: "Tessa nods slowly. Thirty-three minutes is a long time to sit at a desk after a crash.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: -4 }],
        },
        {
          id: "opt_motive",
          label: "Her professional motive.",
          detail: "Maya cut her from the byline that same day. It doesn't make her a killer. It makes her a witness with a stake.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: -3 }],
        },
      ],
    },

    // -------------------------------------------------------------- Witness 2: Marcus
    {
      id: "scene_marcus_direct",
      type: "courtroom",
      title: "Marcus Reed",
      phase: "Direct Examination",
      next: "scene_marcus_cross",
      onEnter: [
        { kind: "unlockEvidence", evidenceId: "ev_hallway_footage" },
        { kind: "unlockTimeline", entryId: "tl_0914" },
        { kind: "unlockTimeline", entryId: "tl_0934" },
      ],
      lines: [
        { speakerId: "char_hart", text: "What is your occupation?" },
        { speakerId: "wit_marcus", text: "I'm a security officer at WNDR." },
        { speakerId: "char_hart", text: "Did you see Evan Brooks on October 17?" },
        { speakerId: "wit_marcus", text: "Yes. The hallway camera recorded him entering the Studio B area at 9:14." },
        { text: "The prosecution displays the footage. A man in a dark jacket, walking fast.", action: true },
        { speakerId: "char_hart", text: "How did he appear?" },
        { speakerId: "wit_marcus", text: "Angry. He walked past without answering when I greeted him." },
        { speakerId: "char_hart", text: "Did you see him leave through the front entrance?" },
        { speakerId: "wit_marcus", text: "No." },
        { speakerId: "char_hart", text: "At 9:34, the camera recorded a person leaving the Studio B hallway. Why is that person's face not visible?" },
        { speakerId: "wit_marcus", text: "The camera glitched. The system is old. It happens." },
        { speakerId: "char_hart", text: "Did any unknown visitor enter through the front entrance?" },
        { speakerId: "wit_marcus", text: "No." },
      ],
    },
    {
      id: "scene_marcus_cross",
      type: "courtroom",
      title: "Marcus Reed",
      phase: "Cross-Examination",
      next: "scene_marcus_evidence",
      onEnter: [
        { kind: "unlockEvidence", evidenceId: "ev_maintenance_log" },
        { kind: "unlockEvidence", evidenceId: "ev_alarm_log" },
        { kind: "unlockTimeline", entryId: "tl_0922" },
        { kind: "unlockTimeline", entryId: "tl_0937" },
      ],
      lines: [
        { speakerId: "char_reyes", text: "You were not watching the cameras continuously that evening, were you?" },
        { speakerId: "wit_marcus", text: "No. An alarm went off on the second floor." },
        { speakerId: "char_reyes", text: "When did you leave the Security Office?" },
        { speakerId: "wit_marcus", text: "Around 9:22." },
        { speakerId: "char_reyes", text: "When did you return?" },
        { speakerId: "wit_marcus", text: "Around 9:37." },
        { speakerId: "char_reyes", text: "So you were absent during the likely time of the attack." },
        { speakerId: "wit_marcus", text: "...Yes." },
        { speakerId: "char_reyes", text: "What caused the alarm?" },
        { speakerId: "wit_marcus", text: "We never found out. It appeared to be false." },
        { speakerId: "char_reyes", text: "Could someone enter through the parking garage without passing the front desk?" },
        { speakerId: "wit_marcus", text: "Employees could." },
        { speakerId: "char_reyes", text: "You said the camera frequently glitched. The maintenance log shows no recorded glitch in the previous six weeks." },
        { speakerId: "wit_marcus", text: "Not every glitch gets written down." },
        { speakerId: "char_reyes", text: "Who could access the security administrator account?" },
        { speakerId: "wit_marcus", text: "Me. The technology contractor. And Mr. Vale." },
        { speakerId: "char_reyes", text: "Mr. Richard Vale. The station owner." },
        { speakerId: "wit_marcus", text: "Yes." },
        { speakerId: "char_reyes", text: "Did you immediately tell the police that Mr. Vale had previously asked you to erase footage?" },
        { speakerId: "wit_marcus", text: "No." },
        { speakerId: "char_reyes", text: "Why not?" },
        { speakerId: "wit_marcus", text: "It was unrelated. It showed him arguing with an advertiser. He didn't want it leaked." },
        { speakerId: "char_reyes", text: "Mr. Vale helped you obtain this job after you were fired from another security company." },
        { speakerId: "wit_marcus", text: "...Yes." },
        { speakerId: "char_reyes", text: "No further questions." },
      ],
    },
    {
      id: "scene_marcus_evidence",
      type: "evidence_review",
      title: "Evidence Locker",
      next: "scene_marcus_focus",
      requireAll: true,
      prompt:
        "The footage plays on the courtroom monitor: 9:14, the empty desk, and four torn seconds " +
        "at 9:34. Open the record alongside it.",
      stations: [
        {
          id: "station_marcus_monitor",
          label: "Security monitor",
          detail: "Scrub the 9:14 and 9:34 clips frame by frame.",
          evidenceIds: ["ev_hallway_footage"],
        },
        {
          id: "station_marcus_export",
          label: "Export metadata",
          detail: "Confirm the jury received an exported copy, not the original server file.",
          evidenceIds: ["ev_admin_list"],
        },
        {
          id: "station_marcus_map",
          label: "Building map",
          detail: "Trace the front, garage, and service-door routes.",
          evidenceIds: ["ev_alarm_log"],
        },
      ],
      questions: [
        "Could an exported copy be edited?",
        "Who could enter without passing the front desk?",
        "Who could access the administrator account?",
      ],
      localDeduction: "\"No unknown visitor entered the front\" does not mean nobody else entered the building.",
      evidenceIds: ["ev_hallway_footage", "ev_maintenance_log", "ev_alarm_log", "ev_admin_list"],
    },
    {
      id: "scene_marcus_focus",
      type: "choice",
      title: "The Footage",
      next: "scene_marcus_transcript",
      prompt: "You watch the clips three times. What detail matters most?",
      options: [
        {
          id: "opt_entered",
          label: "Evan entered Studio B.",
          detail: "Nobody disputes this. Evan says it himself. A fact both sides agree on cannot decide the case.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: 4 }],
        },
        {
          id: "opt_resembles",
          label: "The figure at 9:34 resembles Evan.",
          detail: "It resembles a dark jacket of average height. So does Lena. So does Vale. So does most of the staff.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: 3 }],
        },
        {
          id: "opt_absent",
          label: "Marcus was away from the desk.",
          detail: "Fifteen minutes, exactly over the window. Pulled away by an alarm nobody ever explained.",
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -4 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 4 },
          ],
        },
        {
          id: "opt_glitch",
          label: "The glitch does not look like the system's other failures.",
          detail:
            "Six weeks without a fault, and then the image tears over exactly the four seconds " +
            "that would show a face. That is not an old camera. That is a decision.",
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -6 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 8 },
            { kind: "setFlag", flag: "saw_the_glitch", value: true },
          ],
        },
      ],
    },
    {
      id: "scene_marcus_transcript",
      type: "cross_examination",
      title: "Transcript Review: Marcus Reed",
      next: "scene_marcus_question",
      testimonyId: "test_marcus",
      allowBiasFlag: true,
    },
    {
      id: "scene_marcus_question",
      type: "jury_question",
      title: "Jury Question",
      next: "scene_marcus_assess",
      witnessId: "wit_marcus",
      allowed: 2,
      options: [
        {
          id: "q_marcus_alarm",
          question: "Who reported the false alarm?",
          exchange: [
            { speakerId: "char_judge", text: "Who reported the false alarm?" },
            { speakerId: "wit_marcus", text: "The system listed it as an internal equipment alert. It didn't identify a person." },
          ],
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -3 },
            { kind: "addNote", text: "The alarm was an internal alert — the kind a maintenance request raises. It named nobody." },
          ],
        },
        {
          id: "q_marcus_edit",
          question: "Could the footage have been edited?",
          exchange: [
            { speakerId: "char_judge", text: "Could the footage be edited?" },
            { speakerId: "wit_marcus", text: "An administrator could export a video and cut part of it. Editing the original server file would be much harder." },
            { speakerId: "char_judge", text: "Was the video shown to this jury taken directly from the original server?" },
            { text: "Marcus looks at the prosecution table. Then at the floor.", action: true },
            { speakerId: "wit_marcus", text: "No. It was an exported copy." },
          ],
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -7 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 7 },
            { kind: "setFlag", flag: "footage_is_a_copy", value: true },
            { kind: "addNote", text: "The jury has never seen the original footage. Only an export — which an administrator can cut." },
          ],
        },
        {
          id: "q_marcus_entry",
          question: "Could Richard Vale have entered unseen?",
          exchange: [
            { speakerId: "char_judge", text: "Could Mr. Vale enter the building unseen?" },
            { speakerId: "wit_marcus", text: "He could come in from the garage. Or the service door. The service door uses a physical key, so it wouldn't necessarily create a digital record." },
          ],
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -4 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 8 },
            { kind: "unlockEvidence", evidenceId: "ev_service_key" },
            { kind: "addNote", text: "A physical key writes nothing to any log. The owner has one." },
          ],
        },
        {
          id: "q_marcus_angry",
          question: "Why did you describe Evan as angry?",
          exchange: [
            { speakerId: "char_judge", text: "Why did you describe Mr. Brooks as angry?" },
            { speakerId: "wit_marcus", text: "He walked quickly and ignored me. I interpreted that as anger." },
          ],
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -3 },
            { kind: "addNote", text: "'Angry' was an interpretation of a man walking fast. It arrived in evidence as a fact." },
          ],
        },
      ],
    },
    {
      id: "scene_marcus_assess",
      type: "witness_assessment",
      title: "Witness Assessment",
      next: "scene_board",
      witnessId: "wit_marcus",
    },

    // ---------------------------------------------------------------- Witness 3: Shah
    {
      id: "scene_shah_direct",
      type: "courtroom",
      title: "Dr. Priya Shah",
      phase: "Direct Examination",
      next: "scene_shah_cross",
      onEnter: [
        { kind: "unlockEvidence", evidenceId: "ev_award" },
        { kind: "unlockEvidence", evidenceId: "ev_autopsy" },
        { kind: "unlockEvidence", evidenceId: "ev_watch" },
        { kind: "unlockTimeline", entryId: "tl_0925" },
      ],
      lines: [
        { speakerId: "char_hart", text: "What caused Maya Chen's death?" },
        { speakerId: "wit_shah", text: "A single blunt-force injury to the back of the head." },
        { speakerId: "char_hart", text: "Could this broadcasting award have caused that injury?" },
        { text: "The award is lifted from the exhibit table. It is heavier than it looks.", action: true },
        { speakerId: "wit_shah", text: "Yes. Its shape and weight are consistent with the wound." },
        { speakerId: "char_hart", text: "What was the estimated time of death?" },
        { speakerId: "wit_shah", text: "Between 9:25 and 9:50 PM." },
        { speakerId: "char_hart", text: "Did you observe any other injuries?" },
        { speakerId: "wit_shah", text: "A bruise on her left wrist, consistent with someone gripping it." },
        { speakerId: "char_hart", text: "Maya's watch stopped at 9:32. Is that consistent with the attack?" },
        { speakerId: "wit_shah", text: "It could be." },
      ],
    },
    {
      id: "scene_shah_cross",
      type: "courtroom",
      title: "Dr. Priya Shah",
      phase: "Cross-Examination",
      next: "scene_shah_evidence",
      onEnter: [
        { kind: "unlockEvidence", evidenceId: "ev_forensics" },
        { kind: "unlockEvidence", evidenceId: "ev_watch_note" },
      ],
      lines: [
        { speakerId: "char_reyes", text: "Can you say that the award definitely caused the injury?" },
        { speakerId: "wit_shah", text: "No. I can only say it is consistent." },
        { speakerId: "char_reyes", text: "Can you say Maya died at 9:32?" },
        { speakerId: "wit_shah", text: "No." },
        { speakerId: "char_reyes", text: "The watch could have stopped before the attack?" },
        { speakerId: "wit_shah", text: "Yes." },
        { speakerId: "char_reyes", text: "Or after it?" },
        { speakerId: "wit_shah", text: "Yes." },
        { speakerId: "char_reyes", text: "Were there defensive injuries on Maya's hands?" },
        { speakerId: "wit_shah", text: "No." },
        { speakerId: "char_reyes", text: "What might that indicate?" },
        { speakerId: "wit_shah", text: "She may have been attacked unexpectedly. She may have been facing away from the attacker." },
        { speakerId: "char_reyes", text: "Could the attack have occurred after Evan allegedly left at 9:31?" },
        { speakerId: "wit_shah", text: "Yes. That would fall within my estimated range." },
        { speakerId: "char_reyes", text: "Could the wrist bruise have occurred earlier that day?" },
        { speakerId: "wit_shah", text: "Yes." },
      ],
    },
    {
      id: "scene_shah_evidence",
      type: "evidence_review",
      title: "Forensics",
      next: "scene_shah_interpret",
      requireAll: true,
      prompt:
        "The forensics file is passed to the jury box. Read it yourself — the prosecution has been " +
        "summarising it for two days.",
      stations: [
        {
          id: "station_shah_award",
          label: "Forensics table",
          detail: "Rotate the award and inspect the blood, wiped areas, and fingerprint positions.",
          evidenceIds: ["ev_forensics", "ev_award"],
        },
        {
          id: "station_shah_watch",
          label: "Watch examination",
          detail: "Review repair notes showing the watch had malfunctioned earlier.",
          evidenceIds: ["ev_watch", "ev_watch_note"],
        },
        {
          id: "station_shah_time",
          label: "Time-of-death slider",
          detail: "Check every event that falls inside the 9:25-9:50 window.",
          evidenceIds: ["ev_autopsy"],
        },
      ],
      questions: [
        "Does 9:32 establish the murder time?",
        "Why was the upper part of the award wiped while the base was not?",
        "Could an attacker trusted by Maya approach without a struggle?",
      ],
      localDeduction: "The medical evidence supports several sequences, not one exact reconstruction.",
      evidenceIds: ["ev_forensics", "ev_autopsy", "ev_award", "ev_watch", "ev_watch_note"],
    },
    {
      id: "scene_shah_interpret",
      type: "choice",
      title: "The Fingerprints",
      next: "scene_shah_transcript",
      prompt:
        "Evan's prints are on the base of the award. The gripping surface has been wiped. One " +
        "partial print matches no one. Which interpretation is most reasonable?",
      options: [
        {
          id: "opt_strong",
          label: "The fingerprints strongly connect Evan to the killing.",
          detail: "They connect him to an object he worked beside for two years. The part you'd swing was wiped clean.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: 6 }],
        },
        {
          id: "opt_innocent",
          label: "They matter, but there is a possible innocent explanation.",
          detail: "He moved it while setting up the studio. That is testable, and nobody tested it.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: -2 }],
        },
        {
          id: "opt_public",
          label: "They have little value — the award was on public display.",
          detail: "Half the staff has touched it. A print on a shared object proves presence, not violence.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: -4 }],
        },
        {
          id: "opt_framed",
          label: "The wiped surface suggests an attempt to frame Evan.",
          detail:
            "Someone wiped the grip and left the base. That is a person who knew whose prints were " +
            "already on it — and left them there.",
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -6 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 6 },
          ],
        },
      ],
    },
    {
      id: "scene_shah_transcript",
      type: "cross_examination",
      title: "Transcript Review: Dr. Shah",
      next: "scene_shah_recon",
      testimonyId: "test_shah",
      allowBiasFlag: true,
    },
    {
      id: "scene_shah_recon",
      type: "choice",
      title: "Reconstruction",
      next: "scene_shah_assess",
      prompt:
        "The court offers the jury three animated reconstructions of the attack. None of them is " +
        "evidence. All of them will stay in your head. Which do you ask to see?",
      options: [
        {
          id: "opt_recon_a",
          label: "A — the prosecution's theory.",
          detail:
            "Evan argues, grips her wrist, and strikes her as she turns away. It plays smoothly. " +
            "It would play just as smoothly with any man's face on it.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: 5 }],
        },
        {
          id: "opt_recon_b",
          label: "B — the defense's theory.",
          detail:
            "Evan leaves. Someone Maya trusts enters. They talk about payment records. She turns " +
            "to get them, and does not turn back. It also plays smoothly. That is the problem.",
          effects: [{ kind: "adjustConfidence", target: "suspect_vale", delta: 5 }],
        },
        {
          id: "opt_recon_c",
          label: "C — no reconstruction. Show only what is known.",
          detail:
            "The room stays dark except for the victim and the award. No face, no sequence, no story. " +
            "It is the only version of the night that does not invent anything — and the only one " +
            "the evidence actually supports.",
          effects: [
            { kind: "setFlag", flag: "refused_the_story", value: true },
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -3 },
          ],
        },
      ],
    },
    {
      id: "scene_shah_assess",
      type: "witness_assessment",
      title: "Witness Assessment",
      next: "scene_board",
      witnessId: "wit_shah",
    },

    // ---------------------------------------------------------------- Witness 4: Cole
    {
      id: "scene_cole_direct",
      type: "courtroom",
      title: "Detective Aaron Cole",
      phase: "Direct Examination",
      next: "scene_cole_cross",
      onEnter: [
        { kind: "unlockEvidence", evidenceId: "ev_access_log" },
        { kind: "unlockTimeline", entryId: "tl_0941" },
      ],
      lines: [
        { speakerId: "char_hart", text: "What led you to arrest Evan Brooks?" },
        { speakerId: "wit_cole", text: "His relationship with the victim. The threatening message. The argument. His presence at the scene. The witness identification. And his fingerprints on the weapon." },
        { text: "The prosecutor displays the recovered message.", action: true },
        { speakerId: "char_hart", text: "'If you go forward without me, you'll regret what happens next.' What did that message mean to you?" },
        { speakerId: "wit_cole", text: "It appeared to be a threat." },
        { speakerId: "char_hart", text: "Did Evan have access to Maya's files?" },
        { speakerId: "wit_cole", text: "Yes. He knew her password." },
        { speakerId: "char_hart", text: "What happened to Maya's report?" },
        { speakerId: "wit_cole", text: "It was deleted at 9:41, using her account." },
        { speakerId: "char_hart", text: "Could Evan have deleted it?" },
        { speakerId: "wit_cole", text: "Yes." },
        { speakerId: "char_hart", text: "Why would he do that?" },
        { speakerId: "wit_cole", text: "To make the murder appear connected to the Northstar investigation, instead of to his personal conflict with the victim." },
      ],
    },
    {
      id: "scene_cole_cross",
      type: "courtroom",
      title: "Detective Aaron Cole",
      phase: "Cross-Examination",
      next: "scene_cole_evidence",
      onEnter: [
        { kind: "unlockEvidence", evidenceId: "ev_cole_notes" },
        { kind: "unlockEvidence", evidenceId: "ev_message_thread" },
        { kind: "unlockEvidence", evidenceId: "ev_editing_log" },
        { kind: "unlockTimeline", entryId: "tl_0939" },
        { kind: "unlockTimeline", entryId: "tl_0944" },
        { kind: "unlockTimeline", entryId: "tl_1054" },
      ],
      lines: [
        { speakerId: "char_reyes", text: "What time did you first describe Evan as your primary suspect?" },
        { speakerId: "wit_cole", text: "I don't remember." },
        { speakerId: "char_reyes", text: "Your notes say 10:54 PM. Forty-six minutes after police were called." },
        { speakerId: "wit_cole", text: "He was the last known person to argue with the victim." },
        { speakerId: "char_reyes", text: "Had you interviewed Richard Vale at that point?" },
        { speakerId: "wit_cole", text: "No." },
        { speakerId: "char_reyes", text: "Had you examined the Northstar payment?" },
        { speakerId: "wit_cole", text: "No." },
        { speakerId: "char_reyes", text: "Had you determined who triggered the false alarm?" },
        { speakerId: "wit_cole", text: "No." },
        { speakerId: "char_reyes", text: "Did you seize the original security server?" },
        { speakerId: "wit_cole", text: "No. The station provided an exported file." },
        { speakerId: "char_reyes", text: "Did you test Lena Ortiz's jacket immediately?" },
        { speakerId: "wit_cole", text: "No." },
        { speakerId: "char_reyes", text: "Did you find Maya's blood on anything belonging to Evan Brooks?" },
        { speakerId: "wit_cole", text: "No." },
        { speakerId: "char_reyes", text: "Did you recover the complete message Evan sent Maya?" },
        { speakerId: "wit_cole", text: "No." },
        { speakerId: "char_reyes", text: "So you interpreted an incomplete message as a threat, selected Evan as your primary suspect, and then failed to preserve several pieces of evidence that might have implicated someone else. Correct?" },
        { speakerId: "char_hart", text: "Objection. Argumentative." },
        { speakerId: "char_judge", text: "Sustained." },
        { text: "The question is withdrawn. It stays in the room anyway.", action: true },
      ],
    },
    {
      id: "scene_cole_evidence",
      type: "evidence_review",
      title: "The Investigation File",
      next: "scene_cole_transcript",
      requireAll: true,
      prompt: "What the police collected — and, more usefully, when they stopped collecting.",
      stations: [
        {
          id: "station_cole_board",
          label: "Investigation board",
          detail: "Arrange when each suspect and clue first entered the investigation.",
          evidenceIds: ["ev_cole_notes"],
        },
        {
          id: "station_cole_message",
          label: "Message recovery tool",
          detail: "Place the threatening excerpt beside the surrounding fragments.",
          evidenceIds: ["ev_evan_message", "ev_message_thread"],
        },
        {
          id: "station_cole_computer",
          label: "Computer activity panel",
          detail: "Inspect Evan's Editing Room account activity around the deletion.",
          evidenceIds: ["ev_access_log", "ev_editing_log"],
        },
      ],
      questions: [
        "Why was Richard interviewed only after Evan's arrest?",
        "Was the missing report recovered?",
        "Could another person use Evan's computer or Maya's account?",
      ],
      localDeduction: "Evidence can point toward Evan while investigative choices also increase uncertainty.",
      evidenceIds: ["ev_cole_notes", "ev_message_thread", "ev_access_log", "ev_editing_log"],
    },
    {
      id: "scene_cole_transcript",
      type: "cross_examination",
      title: "Transcript Review: Detective Cole",
      next: "scene_cole_balance",
      testimonyId: "test_cole",
      allowBiasFlag: true,
    },
    {
      id: "scene_cole_balance",
      type: "balance",
      title: "The Ledger",
      next: "scene_cole_question",
      prompt:
        "You draw a line down a page of your notebook. Every fact the prosecution has, and what " +
        "sits opposite it. This is the case, laid flat.",
      rows: [
        { id: "row_argument", guilt: "Evan argued with Maya.", doubt: "No blood was found on Evan — not on his clothes, his car, or his home." },
        { id: "row_prints", guilt: "His fingerprints were on the award.", doubt: "He had handled it before. The gripping surface was wiped clean." },
        { id: "row_threat", guilt: "He sent an apparent threat.", doubt: "The message is a fragment. The sentence around it is about a lawsuit." },
        { id: "row_password", guilt: "He knew Maya's password.", doubt: "So did anyone who walked past her open screen. The deletion used her physical card." },
        { id: "row_figure", guilt: "A figure resembling him left at 9:34.", doubt: "The witness could not see the figure's face — and said so, that night." },
        { id: "row_minimized", guilt: "He minimized the argument to police.", doubt: "The police named him primary suspect 46 minutes in, before investigating anyone else." },
      ],
    },
    {
      id: "scene_cole_question",
      type: "jury_question",
      title: "Jury Question",
      next: "scene_cole_assess",
      witnessId: "wit_cole",
      allowed: 2,
      options: [
        {
          id: "q_cole_vale",
          question: "Why wasn't Richard Vale investigated first?",
          exchange: [
            { speakerId: "char_judge", text: "Why was Mr. Vale not investigated first?" },
            { speakerId: "wit_cole", text: "We did investigate Mr. Vale. The evidence against Mr. Brooks was more immediate." },
            { speakerId: "char_judge", text: "When was Mr. Vale formally interviewed?" },
            { speakerId: "wit_cole", text: "...The afternoon after Evan's arrest." },
          ],
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -6 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 6 },
            { kind: "addNote", text: "Vale was interviewed the day AFTER the arrest. The case was closed before he was opened." },
          ],
        },
        {
          id: "q_cole_report",
          question: "Was the deleted report ever recovered?",
          exchange: [
            { speakerId: "char_judge", text: "Was the missing report recovered?" },
            { speakerId: "wit_cole", text: "Only fragments. Most of the underlying payment documents were never located." },
          ],
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -4 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 5 },
            { kind: "addNote", text: "The payment documents are simply gone. The one person they embarrassed is not the defendant." },
          ],
        },
        {
          id: "q_cole_computer",
          question: "Could someone else have used Evan's computer?",
          exchange: [
            { speakerId: "char_judge", text: "Could someone else have used Mr. Brooks's computer?" },
            { speakerId: "wit_cole", text: "Possibly. His account was active in the Editing Room at 9:39 and 9:44, but we cannot prove he was physically at the keyboard." },
          ],
          effects: [
            { kind: "addNote", text: "Cole's own answer cuts both ways: a log records an account, not a body. Including the log that damns Evan." },
          ],
        },
        {
          id: "q_cole_alarm",
          question: "Did the police investigate the alarm?",
          exchange: [
            { speakerId: "char_judge", text: "Did the police investigate the false alarm?" },
            { speakerId: "wit_cole", text: "We reviewed it. We could not identify its source." },
            { speakerId: "char_judge", text: "Was the alarm treated as potentially connected to the murder?" },
            { speakerId: "wit_cole", text: "Not initially." },
          ],
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -5 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 5 },
            { kind: "addNote", text: "An unexplained alarm emptied the security desk for the exact fifteen minutes of the murder. It was not treated as connected." },
          ],
        },
      ],
    },
    {
      id: "scene_cole_assess",
      type: "witness_assessment",
      title: "Witness Assessment",
      next: "scene_board",
      witnessId: "wit_cole",
    },

    // ---------------------------------------------------------------- Witness 5: Vale
    {
      id: "scene_vale_direct",
      type: "courtroom",
      title: "Richard Vale",
      phase: "Direct Examination",
      next: "scene_vale_cross",
      onEnter: [
        { kind: "unlockEvidence", evidenceId: "ev_northstar_contract" },
        { kind: "unlockTimeline", entryId: "tl_0935" },
      ],
      lines: [
        { text: "The prosecution calls Richard Vale — to close the door the defense has been prying at all week.", action: true },
        { speakerId: "char_hart", text: "What is your position at WNDR?" },
        { speakerId: "wit_vale", text: "I own and manage the station." },
        { speakerId: "char_hart", text: "Did WNDR receive money from Northstar Industries?" },
        { speakerId: "wit_vale", text: "Yes. It was a legitimate advertising agreement." },
        { speakerId: "char_hart", text: "Did Northstar pay you to suppress Maya's report?" },
        { speakerId: "wit_vale", text: "Absolutely not." },
        { speakerId: "char_hart", text: "Where were you on the night Maya died?" },
        { speakerId: "wit_vale", text: "At dinner with a prospective investor. I left the restaurant around 9:35." },
        { speakerId: "char_hart", text: "Did you return to WNDR?" },
        { speakerId: "wit_vale", text: "Briefly. I had forgotten my laptop." },
        { speakerId: "char_hart", text: "Did you enter Studio B?" },
        { speakerId: "wit_vale", text: "No." },
        { speakerId: "char_hart", text: "Did you kill Maya Chen?" },
        { speakerId: "wit_vale", text: "No." },
      ],
    },
    {
      id: "scene_vale_cross",
      type: "courtroom",
      title: "Richard Vale",
      phase: "Cross-Examination",
      next: "scene_vale_evidence",
      onEnter: [
        { kind: "unlockEvidence", evidenceId: "ev_northstar_email" },
        { kind: "unlockEvidence", evidenceId: "ev_payroll_notice" },
        { kind: "unlockEvidence", evidenceId: "ev_vale_folder" },
        { kind: "unlockEvidence", evidenceId: "ev_laptop_photo" },
        { kind: "unlockEvidence", evidenceId: "ev_garage_log" },
        { kind: "unlockEvidence", evidenceId: "ev_phone_gap" },
        { kind: "unlockTimeline", entryId: "tl_0942" },
        { kind: "unlockTimeline", entryId: "tl_0947" },
        { kind: "unlockTimeline", entryId: "tl_0952" },
      ],
      lines: [
        { speakerId: "char_reyes", text: "WNDR was experiencing serious financial problems. Correct?" },
        { speakerId: "wit_vale", text: "We had temporary cash-flow difficulties." },
        { speakerId: "char_reyes", text: "The $250,000 Northstar payment prevented the station from missing payroll." },
        { speakerId: "wit_vale", text: "Yes." },
        { speakerId: "char_reyes", text: "And Northstar knew Maya was investigating it." },
        { speakerId: "wit_vale", text: "I assume so." },
        { text: "The defense displays an email: 'We expect the station's programming to reflect the spirit of our partnership.'", action: true },
        { speakerId: "char_reyes", text: "What did that mean?" },
        { speakerId: "wit_vale", text: "Nothing improper. Advertisers expect professional treatment." },
        { speakerId: "char_reyes", text: "Maya created a folder called 'R. Vale Payments.' Did you know that?" },
        { speakerId: "wit_vale", text: "No." },
        { speakerId: "char_reyes", text: "You testified that you returned to the station to retrieve your laptop." },
        { speakerId: "wit_vale", text: "Yes." },
        { speakerId: "char_reyes", text: "Your laptop was photographed inside your car after the police arrived." },
        { text: "A crime-scene photograph appears on the monitor. The laptop is on the passenger seat.", action: true },
        { speakerId: "wit_vale", text: "...I must have been mistaken. Perhaps I returned for a charger. Or another file." },
        { speakerId: "char_reyes", text: "Your car entered the garage at 9:42 and left at 9:47." },
        { speakerId: "wit_vale", text: "Yes." },
        { speakerId: "char_reyes", text: "You had access to the security administrator account." },
        { speakerId: "wit_vale", text: "Yes, but I didn't alter anything." },
        { speakerId: "char_reyes", text: "You also possessed a physical key to the service entrance." },
        { speakerId: "wit_vale", text: "As the owner, yes." },
        { speakerId: "char_reyes", text: "Why didn't you tell the police about that entrance?" },
        { speakerId: "wit_vale", text: "They didn't ask." },
        { speakerId: "char_reyes", text: "Your phone produced no location data between 9:34 and 9:52." },
        { speakerId: "wit_vale", text: "The battery died." },
        { speakerId: "char_reyes", text: "During the exact period when Maya was likely killed?" },
        { speakerId: "wit_vale", text: "That is a coincidence." },
      ],
    },
    {
      id: "scene_vale_evidence",
      type: "evidence_review",
      title: "The Northstar File",
      next: "scene_vale_transcript",
      requireAll: true,
      prompt: "The payment records the defense has been waiting all trial to hand you.",
      stations: [
        {
          id: "station_vale_garage",
          label: "Parking-garage photos",
          detail: "Confirm the laptop was already in Richard's car.",
          evidenceIds: ["ev_laptop_photo", "ev_garage_log"],
        },
        {
          id: "station_vale_records",
          label: "Northstar records desk",
          detail: "Compare the contract, email, and R. Vale Payments folder.",
          evidenceIds: ["ev_northstar_contract", "ev_northstar_email", "ev_vale_folder"],
        },
        {
          id: "station_vale_access",
          label: "Phone and access panel",
          detail: "Inspect the location-data gap and administrator credentials.",
          evidenceIds: ["ev_phone_gap"],
        },
      ],
      questions: [
        "What exactly did Richard return to retrieve?",
        "When did he learn Maya copied the payment records?",
        "Was he the R.V. in Maya's calendar?",
      ],
      localDeduction: "Richard's presence is established, but his reason changes after physical evidence contradicts it.",
      evidenceIds: [
        "ev_northstar_contract",
        "ev_northstar_email",
        "ev_vale_folder",
        "ev_laptop_photo",
        "ev_garage_log",
        "ev_phone_gap",
      ],
    },
    {
      id: "scene_vale_transcript",
      type: "cross_examination",
      title: "Transcript Review: Richard Vale",
      next: "scene_vale_question",
      testimonyId: "test_vale",
      allowBiasFlag: true,
    },
    {
      id: "scene_vale_question",
      type: "jury_question",
      title: "Jury Question",
      next: "scene_vale_assess",
      witnessId: "wit_vale",
      allowed: 2,
      options: [
        {
          id: "q_vale_retrieve",
          question: "What did you actually retrieve from the station?",
          exchange: [
            { speakerId: "char_judge", text: "Mr. Vale. What did you retrieve?" },
            { speakerId: "wit_vale", text: "I believed it was my laptop. Having seen the photograph, I accept that I was mistaken. It may have been a folder I needed for the next morning." },
            { speakerId: "char_judge", text: "Which folder?" },
            { text: "Vale does not answer. The judge does not ask again.", action: true },
          ],
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -6 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 10 },
            { kind: "addNote", text: "Asked twice what he came back for, the owner of the station could not say." },
          ],
        },
        {
          id: "q_vale_records",
          question: "When did you learn Maya had copied the records?",
          exchange: [
            { speakerId: "char_judge", text: "When did you learn about the copied records?" },
            { speakerId: "wit_vale", text: "After her death. I knew she was investigating Northstar. I did not know she had payment records." },
          ],
          effects: [
            { kind: "adjustConfidence", target: "suspect_vale", delta: 5 },
            { kind: "unlockEvidence", evidenceId: "ev_calendar_entry" },
            { kind: "addNote", text: "He says he learned about the records after she died. Her calendar says she planned to settle it with R.V. that night." },
          ],
        },
        {
          id: "q_vale_footage",
          question: "Could you have altered the footage?",
          exchange: [
            { speakerId: "char_judge", text: "Could you alter the security footage?" },
            { speakerId: "wit_vale", text: "I had administrator credentials. But I wouldn't know how to edit a video." },
          ],
          effects: [
            { kind: "adjustConfidence", target: "suspect_vale", delta: 6 },
            { kind: "addNote", text: "He didn't say no. He said he wouldn't know how — while holding the credentials to do it." },
          ],
        },
        {
          id: "q_vale_meeting",
          question: "Did you meet Maya that night?",
          exchange: [
            { speakerId: "char_judge", text: "Did you meet Maya Chen that night?" },
            { text: "Vale pauses. It is the longest pause of the trial.", action: true },
            { speakerId: "wit_vale", text: "No." },
            { speakerId: "char_judge", text: "Were you the person identified as 'R.V.' in Maya's calendar?" },
            { speakerId: "wit_vale", text: "I don't know. She never arranged a meeting with me." },
          ],
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -7 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 12 },
            { kind: "unlockEvidence", evidenceId: "ev_calendar_entry" },
            { kind: "setFlag", flag: "pressed_vale", value: true },
            { kind: "addNote", text: "'Meet R.V. — settle this tonight.' He does not know who R.V. is. Nobody else in the building has those initials." },
          ],
        },
      ],
    },
    {
      id: "scene_vale_assess",
      type: "witness_assessment",
      title: "Witness Assessment",
      next: "scene_vale_juryroom",
      witnessId: "wit_vale",
    },
    {
      id: "scene_vale_juryroom",
      type: "choice",
      title: "The Jury Room",
      next: "scene_board",
      prompt: "Does Richard Vale's testimony affect the case against Evan Brooks?",
      lines: [
        { speakerId: "juror_grace", text: "Richard is hiding something. That doesn't mean Evan didn't do it." },
        { speakerId: "juror_malcolm", text: "It means the police arrested Evan without seriously investigating a man with motive, access, and no alibi." },
        { speakerId: "juror_tessa", text: "Richard arrived at 9:42. If Maya died at 9:32, he couldn't have done it." },
        { speakerId: "juror_noah", text: "But the medical examiner said she could have died as late as 9:50. And the 9:32 came off a broken watch." },
      ],
      options: [
        {
          id: "opt_significant",
          label: "Significantly. It creates strong reasonable doubt.",
          detail:
            "Malcolm: 'Thank you.' Tessa: 'If both men remain reasonably possible, I don't see how " +
            "we convict either.'",
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -8 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 6 },
          ],
        },
        {
          id: "opt_somewhat",
          label: "Somewhat. He's suspicious, but he may be unrelated.",
          detail: "Fair. Suspicious and unrelated is a real possibility — and so is suspicious and related.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: -3 }],
        },
        {
          id: "opt_little",
          label: "Very little. The evidence against Evan is still stronger.",
          detail: "Grace: 'Exactly.' Malcolm puts down his pen.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: 6 }],
        },
        {
          id: "opt_accomplice",
          label: "It makes Evan look worse — maybe someone helped him.",
          detail:
            "There is no evidence of any relationship between these two men. You have invented a " +
            "conspiracy to protect a conclusion. That is the exact error the defense accused the " +
            "police of making.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: 8 }],
        },
      ],
    },

    // ------------------------------------------------------------ The defendant
    {
      id: "scene_evan_direct",
      type: "courtroom",
      title: "Evan Brooks",
      phase: "Direct Examination",
      next: "scene_evan_cross",
      onEnter: [
        { kind: "unlockTimeline", entryId: "tl_0931" },
        { kind: "unlockTimeline", entryId: "tl_0933" },
      ],
      lines: [
        { text: "He does not have to testify. He is going to anyway. Reyes does not look happy about it.", action: true },
        { speakerId: "char_reyes", text: "Why did Maya ask you to meet her in Studio B?" },
        { speakerId: "wit_evan", text: "She wanted to tell me she was airing the Northstar report without my approval." },
        { speakerId: "char_reyes", text: "Why did that upset you?" },
        { speakerId: "wit_evan", text: "Some of the payment records weren't verified. If we accused Richard and got it wrong, Maya could lose her career. The station could be sued into bankruptcy." },
        { speakerId: "char_reyes", text: "Did you shout at her?" },
        { speakerId: "wit_evan", text: "Yes." },
        { speakerId: "char_reyes", text: "Did you say, 'You can't do this without me'?" },
        { speakerId: "wit_evan", text: "I said, 'You can't verify this without me.' Lena must not have heard the middle." },
        { speakerId: "char_reyes", text: "What happened next?" },
        { speakerId: "wit_evan", text: "Maya told me I was either with her or in her way. I left." },
        { speakerId: "char_reyes", text: "Was she alive?" },
        { speakerId: "wit_evan", text: "Yes." },
        { speakerId: "char_reyes", text: "Where did you go?" },
        { speakerId: "wit_evan", text: "To the Editing Room. I worked on another segment." },
        { speakerId: "char_reyes", text: "Did you strike Maya?" },
        { speakerId: "wit_evan", text: "No." },
        { speakerId: "char_reyes", text: "Did you delete her report?" },
        { speakerId: "wit_evan", text: "No." },
        { speakerId: "char_reyes", text: "What did you mean when you wrote, 'You'll regret what happens next'?" },
        { speakerId: "wit_evan", text: "I was warning her that an unverified accusation could destroy her career. It wasn't a threat." },
        { speakerId: "char_reyes", text: "Why were your fingerprints on the award?" },
        { speakerId: "wit_evan", text: "I moved it earlier that week, while I was setting up the studio." },
        { speakerId: "char_reyes", text: "Did you create a backup of Maya's report?" },
        { speakerId: "wit_evan", text: "Yes. Three days earlier." },
        { speakerId: "char_reyes", text: "Where is it?" },
        { speakerId: "wit_evan", text: "I don't know. It should have been on an external drive in Maya's desk." },
      ],
    },
    {
      id: "scene_evan_cross",
      type: "courtroom",
      title: "Evan Brooks",
      phase: "Cross-Examination",
      next: "scene_evan_transcript",
      lines: [
        { speakerId: "char_hart", text: "Maya ended your relationship three weeks before her death?" },
        { speakerId: "wit_evan", text: "Yes." },
        { speakerId: "char_hart", text: "She removed you from the most important story of your career?" },
        { speakerId: "wit_evan", text: "She made a reckless decision." },
        { speakerId: "char_hart", text: "You were angry." },
        { speakerId: "wit_evan", text: "Yes." },
        { speakerId: "char_hart", text: "You threatened that she would regret moving forward." },
        { speakerId: "wit_evan", text: "I warned her." },
        { speakerId: "char_hart", text: "You knew her password." },
        { speakerId: "wit_evan", text: "Yes." },
        { speakerId: "char_hart", text: "Your fingerprints were on the object that killed her." },
        { speakerId: "wit_evan", text: "Because I had handled it." },
        { speakerId: "char_hart", text: "You originally told Detective Cole that the argument was 'minor'." },
        { speakerId: "wit_evan", text: "I was in shock. I didn't want him to think I had killed her." },
        { speakerId: "char_hart", text: "An innocent man was already worried that the police would think he killed her?" },
        { speakerId: "wit_evan", text: "My ex-girlfriend was dead in the room where we had just argued. Of course I was worried." },
        { speakerId: "char_hart", text: "You also deleted personal messages between yourself and Maya." },
        { speakerId: "wit_evan", text: "After our breakup. Before she died." },
        { speakerId: "char_hart", text: "You cannot produce the supposed backup." },
        { speakerId: "wit_evan", text: "No." },
        { speakerId: "char_hart", text: "And no witness can confirm that you were physically in the Editing Room." },
        { speakerId: "wit_evan", text: "No." },
        { speakerId: "char_hart", text: "So the jury has only your word that Maya Chen was alive when you left." },
        { text: "A long silence. Evan looks at the jury box. At you.", action: true },
        { speakerId: "wit_evan", text: "Yes." },
      ],
    },
    {
      id: "scene_evan_transcript",
      type: "cross_examination",
      title: "Transcript Review: Evan Brooks",
      next: "scene_evan_question",
      testimonyId: "test_evan",
      allowBiasFlag: false,
    },
    {
      id: "scene_evan_question",
      type: "jury_question",
      title: "Jury Question",
      next: "scene_evan_assess",
      witnessId: "wit_evan",
      allowed: 2,
      options: [
        {
          id: "q_evan_report",
          question: "Why didn't you report your concerns about Vale to anyone?",
          exchange: [
            { speakerId: "char_judge", text: "Why did you not report your concerns?" },
            { speakerId: "wit_evan", text: "I didn't know Maya was in danger. I thought Richard might cancel the report, or fire her. I never imagined someone would kill her." },
          ],
          effects: [{ kind: "addNote", text: "Evan expected Vale to kill the story, not the reporter." }],
        },
        {
          id: "q_evan_backup",
          question: "Who knew about the backup?",
          exchange: [
            { speakerId: "char_judge", text: "Who knew a backup existed?" },
            { speakerId: "wit_evan", text: "Maya. Lena. Me. And Richard may have known — Maya mentioned protecting her files at a staff meeting." },
          ],
          effects: [
            { kind: "adjustConfidence", target: "suspect_vale", delta: 5 },
            { kind: "addNote", text: "Vale may have known a backup existed. It has never been found." },
          ],
        },
        {
          id: "q_evan_left",
          question: "When exactly did you leave Studio B?",
          exchange: [
            { speakerId: "char_judge", text: "When did you leave Studio B?" },
            { speakerId: "wit_evan", text: "I looked at the Editing Room clock when I walked in. It said 9:33. So I left Studio B around 9:31." },
            { text: "The figure on the hallway camera leaves at 9:34. Either Evan is lying by three minutes, or the figure is not Evan.", action: true },
          ],
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -5 },
            { kind: "setFlag", flag: "found_the_gap", value: true },
            { kind: "addNote", text: "Evan left at 9:31. The figure leaves at 9:34. Three minutes that belong to somebody." },
          ],
        },
        {
          id: "q_evan_card",
          question: "Did you use Maya's access card?",
          exchange: [
            { speakerId: "char_judge", text: "Did you use Maya's access card?" },
            { speakerId: "wit_evan", text: "No. I never touched it that night." },
          ],
          effects: [
            { kind: "addNote", text: "Someone used Maya's card at 9:41. Evan denies it. Nobody has ever explained who did." },
          ],
        },
      ],
    },
    // §3.1 — the defendant gets a credibility read too. Evan is the single most interesting
    // judgment in the case (a man who admits he lied, on the stand against counsel's advice),
    // and his authored `baselineCredibility: 55` was unreachable by scoring until this scene
    // existed. Placed after his jury questions, before the board releases the player.
    {
      id: "scene_evan_assess",
      type: "witness_assessment",
      title: "Evan Brooks",
      next: "scene_board",
      witnessId: "wit_evan",
    },

    // ---------------------------------------------------------------- Closing
    {
      id: "scene_closing",
      type: "courtroom",
      title: "Closing Arguments",
      phase: "The Last Word",
      next: "scene_initial_vote",
      lines: [
        { speakerId: "char_hart", text: "The defense wants this case to become a mystery novel." },
        { speakerId: "char_hart", text: "It wants you to chase false alarms, corporate emails, missing files, and every person who might have disliked Maya Chen." },
        { speakerId: "char_hart", text: "But this trial is about evidence." },
        { speakerId: "char_hart", text: "Evan Brooks was angry. He felt betrayed, professionally and personally. He threatened her. He met her in a private studio. A witness heard him shout, and then heard a crash. His fingerprints are on the weapon. A person matching him left moments later." },
        { speakerId: "char_hart", text: "He lied about the intensity of the argument. He knew her password. He had the opportunity to delete her report and manufacture the appearance of a corporate conspiracy." },
        { speakerId: "char_hart", text: "Richard Vale may be dishonest. The investigation may not have been perfect. The law does not require perfect witnesses or a perfect investigation." },
        { speakerId: "char_hart", text: "It requires proof beyond a reasonable doubt. It does not require proof beyond every imaginable doubt." },
        { speakerId: "char_hart", text: "Return the only verdict consistent with the evidence. Guilty." },
        { text: "Reyes stands. She does not go to the podium.", action: true },
        { speakerId: "char_reyes", text: "The prosecution calls this case simple because simplicity protects it from questions it cannot answer." },
        { speakerId: "char_reyes", text: "Where is Maya's blood on Evan?" },
        { speakerId: "char_reyes", text: "Why was her access card used after he says he left?" },
        { speakerId: "char_reyes", text: "Why was her report deleted?" },
        { speakerId: "char_reyes", text: "Who triggered the false alarm?" },
        { speakerId: "char_reyes", text: "Why did the camera fail at the exact moment the person leaving might have been identified?" },
        { speakerId: "char_reyes", text: "Why did Richard Vale return during the estimated time of death, and lie about retrieving a laptop that was already inside his car?" },
        { speakerId: "char_reyes", text: "The prosecution asks you to interpret every uncertainty against Evan. His warning becomes a threat. His old fingerprint becomes proof of murder. His fear of being blamed becomes evidence of guilt." },
        { speakerId: "char_reyes", text: "Meanwhile, everything pointing away from him is called a distraction." },
        { speakerId: "char_reyes", text: "You are not required to decide who killed Maya Chen. You are not required to trust Evan Brooks. You may believe he is angry, dishonest and suspicious — and still find him not guilty." },
        { speakerId: "char_reyes", text: "The question is whether the prosecution eliminated reasonable doubt." },
        { speakerId: "char_reyes", text: "It did not." },
        { speakerId: "char_judge", text: "Members of the jury. You must consider only the evidence presented in this court." },
        { speakerId: "char_judge", text: "The defendant is presumed innocent unless the prosecution proves each element of the offense beyond a reasonable doubt." },
        { speakerId: "char_judge", text: "A reasonable doubt is not an imaginary or purely speculative doubt. It is a doubt based on reason and evidence — or on the lack of evidence." },
        { speakerId: "char_judge", text: "You do not need to agree on the identity of another possible perpetrator." },
        { speakerId: "char_judge", text: "Your verdict must be unanimous. You may retire." },
      ],
    },

    // ---------------------------------------------------------------- Deliberation
    {
      id: "scene_initial_vote",
      type: "vote",
      title: "Initial Ballot",
      next: "scene_delib_1",
      suspectId: "suspect_brooks",
      allowUndecided: true,
      prompt:
        "The foreperson distributes paper ballots. Nobody has said a word yet. " +
        "Commonwealth v. Evan Brooks — initial vote.",
      jurorVotes: [
        { jurorId: "juror_grace", vote: "guilty" },
        { jurorId: "juror_malcolm", vote: "not_guilty" },
        { jurorId: "juror_tessa", vote: "undecided" },
        { jurorId: "juror_noah", vote: "undecided" },
        { jurorId: "juror_foreperson", vote: "guilty" },
      ],
    },
    {
      id: "scene_delib_1",
      type: "choice",
      title: "Deliberation I — The Strongest Evidence",
      next: "scene_delib_2",
      prompt: "Which piece of the prosecution's case do you take apart first?",
      lines: [
        { speakerId: "juror_foreperson", text: "Let's start with the strongest evidence against him." },
        { speakerId: "juror_grace", text: "The argument, the threat, the fingerprints. How many coincidences do we need?" },
        { speakerId: "juror_malcolm", text: "They only point at him if we accept the prosecution's reading of every single fact." },
        { speakerId: "juror_tessa", text: "The fingerprints concern me. But the absence of blood is very difficult to explain." },
      ],
      options: [
        {
          id: "opt_prints",
          label: "The fingerprints — on the base, not the grip.",
          detail:
            "Tessa: 'He lifted it. He didn't swing it. And the part you'd swing was wiped by someone " +
            "who left his prints exactly where they'd be found.'",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: -5 }],
        },
        {
          id: "opt_lena",
          label: "Lena's identification — which she gave to a television, not to the police.",
          detail: "Malcolm: 'The night it happened, she couldn't identify anyone. Then she watched the news.'",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: -5 }],
        },
        {
          id: "opt_message",
          label: "The message — a fragment presented as a sentence.",
          detail: "Noah reads the full thread twice. 'That's... not a threat. That's a producer panicking about a lawsuit.'",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: -5 }],
        },
        {
          id: "opt_footage",
          label: "The footage — an export, not the original, with a hole in it.",
          detail:
            "Grace: 'You're saying someone edited it.' Tessa: 'She's saying nobody checked. Those " +
            "aren't the same thing, and only one of them is the state's job.'",
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -6 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 5 },
          ],
        },
        {
          id: "opt_lies",
          label: "Evan's lies. He minimized the argument to police.",
          detail: "Grace: 'Finally.' It is a real point against him — and it is not evidence that he swung the award.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: 6 }],
        },
      ],
    },
    {
      id: "scene_delib_2",
      type: "choice",
      title: "Deliberation II — The Other Man",
      next: "scene_delib_3",
      prompt: "Where does Richard Vale sit in your reasoning?",
      lines: [
        { speakerId: "juror_noah", text: "What about Richard? He lied about why he went back." },
        { speakerId: "juror_grace", text: "Richard being suspicious doesn't make Evan innocent." },
        { speakerId: "juror_malcolm", text: "No. But it creates doubt, when he had the stronger motive and the police barely looked at him." },
        { speakerId: "juror_tessa", text: "He arrived at 9:42. If she died at 9:32, he couldn't have done it." },
        { speakerId: "juror_malcolm", text: "We don't know that she died at 9:32. We know a broken watch stopped at 9:32." },
      ],
      options: [
        {
          id: "opt_reasonable_doubt",
          label: "He creates significant reasonable doubt.",
          detail:
            "Motive, access, a false explanation, a missing eighteen minutes, and administrator " +
            "rights over the only footage. You do not have to prove he did it. You only have to " +
            "notice that nobody proved he didn't.",
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -8 },
            { kind: "adjustConfidence", target: "suspect_vale", delta: 8 },
          ],
        },
        {
          id: "opt_unrelated",
          label: "Suspicious, but probably unrelated.",
          detail: "Possible. Also untested — because the police never tested it.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: -2 }],
        },
        {
          id: "opt_helped",
          label: "He could have helped Evan.",
          detail: "There is no evidence linking these two men in any way. You are building a theory to save a verdict.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: 8 }],
        },
        {
          id: "opt_focus_evan",
          label: "Ignore him. Focus only on evidence involving Evan.",
          detail:
            "Malcolm: 'That's what the police did.' The judge's instruction was that you need not " +
            "identify another perpetrator — not that you must ignore one.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: 6 }],
        },
      ],
    },
    {
      id: "scene_delib_3",
      type: "choice",
      title: "Deliberation III — The Investigation",
      next: "scene_delib_4",
      prompt: "Which investigative failure matters most?",
      lines: [
        { speakerId: "juror_foreperson", text: "Can a flawed investigation still produce the right suspect?" },
        { speakerId: "juror_grace", text: "Of course it can. Police mistakes don't erase Evan's behaviour." },
        { speakerId: "juror_malcolm", text: "Missing evidence matters when the prosecution carries the burden." },
        { speakerId: "juror_noah", text: "I keep thinking about the original video. We never actually saw it." },
      ],
      options: [
        {
          id: "opt_fail_footage",
          label: "They never preserved the original footage.",
          detail:
            "The single piece of evidence that could identify the figure at 9:34 was left in the " +
            "hands of a man with administrator access and a motive. Noah: 'Thank you.'",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: -7 }],
        },
        {
          id: "opt_fail_vale",
          label: "They didn't interview Vale until after the arrest.",
          detail: "The alternative suspect was interviewed the day after they closed the case in their heads.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: -6 }],
        },
        {
          id: "opt_fail_alarm",
          label: "They never identified the false alarm.",
          detail: "The alarm emptied the security desk for the exact fifteen minutes of the murder. Nobody knows who raised it. Nobody looked.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: -6 }],
        },
        {
          id: "opt_fail_jacket",
          label: "They didn't test Lena's jacket for eleven days.",
          detail: "Eleven days is enough time to wash a jacket. It is also enough time to lose a case.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: -4 }],
        },
        {
          id: "opt_fail_none",
          label: "None of it creates reasonable doubt.",
          detail:
            "Grace agrees. Tessa asks how you can be sure that what was never collected would not " +
            "have changed your mind. You do not have an answer, because nobody collected it.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: 8 }],
        },
      ],
    },
    {
      id: "scene_delib_4",
      type: "choice",
      title: "Deliberation IV — The Burden",
      next: "scene_delib_room",
      correctOptionId: "opt_law_alternative",
      explanation:
        "This is the whole game.\n\n'Most likely guilty' is not 'guilty beyond a reasonable doubt'. " +
        "If a reasonable alternative explanation remains standing, the prosecution has not carried " +
        "its burden, and the jury must acquit — even if the jurors privately believe the defendant " +
        "probably did it, even if they cannot name who else could have.\n\nA not-guilty verdict is " +
        "not a finding of innocence. It is a finding that the state did not prove its case.",
      prompt: "Which statement best reflects the law?",
      lines: [
        { speakerId: "juror_grace", text: "I believe Evan probably did it. The evidence is too connected to dismiss." },
        { speakerId: "juror_malcolm", text: "'Probably' is not beyond a reasonable doubt." },
        { speakerId: "juror_tessa", text: "I think either Evan or Richard could have done it. If both remain reasonably possible, I don't see how we convict Evan." },
        { speakerId: "juror_noah", text: "I don't trust Evan. I trust the investigation less." },
      ],
      options: [
        {
          id: "opt_law_likely",
          label: "If Evan is the most likely killer, he should be convicted.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: 6 }],
        },
        {
          id: "opt_law_probably",
          label: "If the jury thinks he probably did it, that is enough.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: 6 }],
        },
        {
          id: "opt_law_alternative",
          label: "If a reasonable alternative remains, the jury must acquit.",
          effects: [
            { kind: "adjustConfidence", target: "suspect_brooks", delta: -10 },
            { kind: "setFlag", flag: "knows_the_burden", value: true },
          ],
        },
        {
          id: "opt_law_unknown",
          label: "If the jury cannot identify the real killer, it cannot reach a verdict.",
          effects: [{ kind: "adjustConfidence", target: "suspect_brooks", delta: 3 }],
        },
      ],
    },
    {
      id: "scene_delib_room",
      type: "deliberation",
      title: "The Jury Room",
      next: "scene_final_vote",
      mode: "ai",
      prompt: "The room has been arguing for six hours. Say your piece.",
      scriptedLines: [
        "Foreperson Alvarez: \"We've been at this for six hours. Let's hear the room one more time, and then we vote.\"",
        "Grace Ellis: \"Nothing I've heard changes the fingerprints, the message, or the crash.\"",
        "Malcolm Price: \"Everything I've heard says the police stopped looking at 10:54 on the first night.\"",
        "Tessa Morgan: \"I can build a coherent night around Evan. I can build one around Richard. That is exactly what doubt means.\"",
        "Noah Kim: \"I keep waiting for someone to tell me who raised that alarm.\"",
        "Foreperson Alvarez: \"Then we vote.\"",
      ],
    },
    {
      id: "scene_final_vote",
      type: "verdict",
      title: "The Verdict",
      next: "scene_cut_verdict",
      prompt:
        "Has the prosecution proven, beyond a reasonable doubt, that Evan Brooks murdered Maya Chen?",
      options: [
        { id: "opt_verdict_guilty", label: "Guilty", suspectId: "suspect_brooks", verdict: "guilty" },
        { id: "opt_verdict_not", label: "Not Guilty", suspectId: "suspect_brooks", verdict: "not_guilty" },
      ],
    },
    {
      id: "scene_cut_verdict",
      type: "cutscene",
      title: "Return of the Jury",
      next: "scene_reveal",
      shots: [
        {
          id: "shot_verdict_door",
          frame: "door",
          caption: true,
          text: "You file back in. Nobody looks at the defendant. Everybody looks at the defendant.",
        },
        {
          id: "shot_verdict_read",
          frame: "figure",
          speakerId: "char_clerk",
          text: "Members of the jury, have you reached a verdict upon which you all agree?",
        },
        {
          id: "shot_verdict_gavel",
          frame: "gavel",
          caption: true,
          text: "It is entered. Whatever happened in Studio B on October 17, this is now the answer.",
        },
      ],
    },
    {
      id: "scene_reveal",
      type: "reveal",
      title: "What Actually Happened",
      next: "scene_report",
      // WRITER NOTE (§3.1 / §5.2.2 true-culprit reveal): naming Vale as the definite killer
      // quietly teaches "acquit because you can point to someone else" — which contradicts the
      // very instruction the game gives (you need NOT identify another perpetrator). For the
      // study, at least one case should leave the truth genuinely unresolved. Two options, both
      // authored here rather than in code (see docs/RESEARCH.md §2.1):
      //   (a) soften these paragraphs so Vale is the strongest unproven possibility, not a fact;
      //   (b) counterbalance Brooks with the guilt-correct case (content/cases/guilt.ts) whose
      //       reveal deliberately does NOT hand the player a tidy alternative culprit.
      paragraphs: [
        "Richard Vale killed Maya Chen.",
        "He learned that she had copied records showing Northstar's payment was tied to the delay of her own report. He raised the false alarm with an internal maintenance request, let himself in through the service door with a key that writes to no log, and waited for Evan to leave.",
        "Maya trusted him enough to turn her back and reach for the records. He struck her once with the award, took her access card, deleted the report at 9:41, and used his administrator credentials to tear the four seconds of hallway footage that would have shown his face. Then he drove out of the garage and invented a laptop.",
        "None of this was ever proven at trial. It was not supposed to be. The evidence in that courtroom could not convict Richard Vale — and that is precisely why it could not convict Evan Brooks either. Reasonable doubt is not a loophole. It is the space where an innocent man survives a case that fits him.",
      ],
      mistakes: [
        "His laptop was already sitting in his car.",
        "The camera glitch looked nothing like the system's real failures — and the log showed six clean weeks.",
        "Maya's folder had his name on it: 'R. Vale Payments'.",
        "He underestimated how long the drive from the restaurant would take, and the garage log timestamped him.",
        "He left a partial print on the award that matches nobody in the file.",
        "He never considered that Evan's workstation would log him two rooms away, either side of 9:41.",
      ],
    },
    {
      id: "scene_report",
      type: "dashboard",
      title: "Juror Report",
    },
  ],

  truth: {
    correctVerdict: [{ suspectId: "suspect_brooks", verdict: "not_guilty" }],
    requiredContradictions: [
      "stmt_lena_id",
      "stmt_lena_overheard",
      "stmt_marcus_glitch",
      "stmt_marcus_visitors",
      "stmt_marcus_footage",
      "stmt_shah_watch",
      "stmt_shah_window",
      "stmt_cole_threat",
      "stmt_cole_thorough",
      "stmt_cole_deletion",
      "stmt_vale_laptop",
      "stmt_vale_phone",
      "stmt_vale_records",
    ],
    reliableEvidenceIds: [
      "ev_maintenance_log",
      "ev_lena_police_statement",
      "ev_forensics",
      "ev_autopsy",
      "ev_access_log",
      "ev_cole_notes",
      "ev_alarm_log",
      "ev_admin_list",
      "ev_laptop_photo",
      "ev_garage_log",
      "ev_phone_gap",
      "ev_message_thread",
    ],
    misleadingEvidenceIds: ["ev_watch", "ev_dark_jacket", "ev_evan_message"],
    biasedWitnessIds: ["wit_lena", "wit_marcus", "wit_cole", "wit_vale"],
  },
};
