// Event logging & telemetry layer — Roadmap §1.1.
//
// The whole behavioural dataset of the study lives here. Every action the player takes flows
// through the reducer (the single mutation point), so a thin middleware around `dispatch`
// serialises each one with a timestamp, a monotonic sequence number, the scene it happened in,
// and a PII-free payload. Nothing here reads `caseFile.truth` — the answer key never enters a
// log the same way it never enters the AI worker (see store/selectors.ts).
//
// SINK: localStorage, plus an optional (default-off) async POST on scene transitions. The study
// coordinator exports a run as JSON from the debrief. See docs/RESEARCH.md for the schema and
// the analysis plan the fields are chosen to support.

export const APP_VERSION = "jury.exe/0.1";

/** Experimental arm — assigned once at onboarding, logged, and never changed mid-run. */
export type ExperimentCondition = "game" | "static_control" | "active_control";

/**
 * Whether the objection clock actually ran. `prefers-reduced-motion` opens the window forever
 * (CrossExamination.tsx), which is a *different* game; §2.3 requires that difference be a
 * logged, controlled condition rather than a silent between-subjects confound.
 */
export type TimingMode = "timed" | "untimed";

/** Baseline covariates gathered at onboarding — §4.3. Values are coarse bands, never PII. */
export interface Covariates {
  ageBand?: string;
  education?: string;
  priorJuryService?: boolean;
  legalTraining?: boolean;
  /**
   * Raw per-item responses to the embedded attitude scales, keyed by item id. The scored
   * subscale means are computed at analysis time from these — see docs/RESEARCH.md §4.3.
   * The items shipped here are PLACEHOLDERS; swap in a licensed validated instrument.
   */
  scaleResponses?: Record<string, number>;
}

export interface TelemetryEvent {
  /** Epoch milliseconds. */
  t: number;
  /** Monotonic within the session — survives clock skew and equal timestamps. */
  seq: number;
  /** Action type (e.g. "PRESENT_EVIDENCE") or a custom event name (e.g. "objection.timing"). */
  type: string;
  /** The scene the event happened in, when known. */
  scene?: string;
  /** Structured, PII-free detail. */
  payload?: unknown;
}

export interface SessionMeta {
  sessionId: string;
  participantId?: string;
  condition: ExperimentCondition;
  timingMode: TimingMode;
  /** Set the moment informed consent is recorded — §1.2. Absent means not yet consented. */
  consentAt?: number;
  startedAt: number;
  caseId?: string;
  covariates?: Covariates;
  appVersion: string;
}

export interface TelemetrySession {
  meta: SessionMeta;
  events: TelemetryEvent[];
}

const STORAGE_KEY = "jury_exe_session";
/** Round-robin cursor for counterbalanced condition assignment — §2.2. */
const ARM_COUNTER_KEY = "jury_exe_arm_counter";

/**
 * Optional network sink. Left null so the app is fully offline by default (the user's chosen
 * sink is localStorage + export). Set to a URL (e.g. the Cloudflare Worker's "/worker/log")
 * to also POST batches on scene transitions; failures are swallowed so a study is never
 * blocked by a dropped request.
 */
const POST_ENDPOINT: string | null = null;

const CONDITIONS: ExperimentCondition[] = ["game", "static_control", "active_control"];

function hasStorage(): boolean {
  try {
    return typeof localStorage !== "undefined";
  } catch {
    return false;
  }
}

function uid(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

/** Counterbalanced assignment: cycle the arms in order so cells fill evenly across participants. */
function nextCondition(): ExperimentCondition {
  if (!hasStorage()) return CONDITIONS[0];
  const n = Number(localStorage.getItem(ARM_COUNTER_KEY) ?? "0");
  localStorage.setItem(ARM_COUNTER_KEY, String(n + 1));
  return CONDITIONS[n % CONDITIONS.length];
}

let session: TelemetrySession | null = null;

function persist(): void {
  if (!session || !hasStorage()) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    /* quota / private-mode — telemetry must never crash the game */
  }
}

/** Load a persisted session (e.g. after a reload mid-study) if one exists. */
export function loadSession(): TelemetrySession | null {
  if (session) return session;
  if (!hasStorage()) return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    session = JSON.parse(raw) as TelemetrySession;
    return session;
  } catch {
    return null;
  }
}

/** The current session, or null if onboarding has not run yet. */
export function getSession(): TelemetrySession | null {
  return session ?? loadSession();
}

/**
 * Begin a fresh study session. Assigns a counterbalanced condition unless one is forced,
 * detects the timing mode from the OS reduced-motion preference, and stamps consent time.
 */
export function beginSession(opts: {
  covariates?: Covariates;
  condition?: ExperimentCondition;
  participantId?: string;
  consented: boolean;
}): TelemetrySession {
  const untimed =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  session = {
    meta: {
      sessionId: uid("s"),
      participantId: opts.participantId,
      condition: opts.condition ?? nextCondition(),
      timingMode: untimed ? "untimed" : "timed",
      consentAt: opts.consented ? Date.now() : undefined,
      startedAt: Date.now(),
      covariates: opts.covariates,
      appVersion: APP_VERSION,
    },
    events: [],
  };
  persist();
  logEvent("session.begin", {
    condition: session.meta.condition,
    timingMode: session.meta.timingMode,
  });
  return session;
}

/**
 * Discard the current session so the next boot runs onboarding (consent + covariates) again.
 * Used by the "new session" affordance — a reload normally re-uses a consented session on purpose,
 * so this is the only sanctioned way back to the consent form without clearing storage by hand.
 * The arm counter is left intact so counterbalancing keeps advancing across participants.
 */
export function clearSession(): void {
  session = null;
  if (!hasStorage()) return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* private-mode — nothing to clear */
  }
}

/** Merge a patch into the session metadata (e.g. attach caseId once a run starts). */
export function updateMeta(patch: Partial<SessionMeta>): void {
  if (!session) return;
  session.meta = { ...session.meta, ...patch };
  persist();
}

let seq = 0;

/**
 * Append one event. No-ops before a session exists so calls scattered through the UI are
 * always safe. Persists synchronously (cheap, and a study can't afford to lose the last
 * events to a crash); the optional network POST is fire-and-forget.
 */
export function logEvent(type: string, payload?: unknown, scene?: string): void {
  const s = getSession();
  if (!s) return;
  s.events.push({ t: Date.now(), seq: seq++, type, scene, payload });
  persist();
}

/** Called by the store middleware on every scene transition — a natural POST batch boundary. */
export function onSceneTransition(scene: string): void {
  logEvent("scene.enter", undefined, scene);
  flush();
}

function flush(): void {
  if (!POST_ENDPOINT || !session) return;
  try {
    void fetch(POST_ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(session),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* offline — the localStorage copy is the source of truth */
  }
}

/** Serialise the whole run for the coordinator to download. */
export function exportSession(): string {
  return JSON.stringify(getSession() ?? { meta: null, events: [] }, null, 2);
}

/** Trigger a browser download of the run as `run_<sessionId>.json`. */
export function downloadSession(): void {
  const s = getSession();
  const name = s ? `run_${s.meta.sessionId}.json` : "run_unknown.json";
  const blob = new Blob([exportSession()], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
