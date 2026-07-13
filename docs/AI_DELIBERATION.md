# AI Deliberation (optional, Phase 3)

The deliberation scene is where fellow jurors react to *your* run — the contradictions
you found, the witnesses you trusted, the confidence you built. It has two modes
(`DeliberationScene.mode` in [DATA_MODEL.md](DATA_MODEL.md)):

- **`'scripted'`** — hand-written lines. Ships in the MVP. The game is complete with this.
- **`'ai'`** — a Cloudflare Worker calls the Anthropic API and returns juror dialogue
  generated from the actual game state. This doc covers that.

> **Why a Worker and not a direct call?** The Anthropic API key must never ship in a
> static front end — anyone could read it from the bundle. The Worker holds the key as a
> secret and is the only thing that talks to Anthropic. The front end talks to the Worker.
> This is exactly what the existing `src/lib/workerClient.ts` and the `/worker` dev proxy
> in `vite.config.js` are for.

```
Browser ──POST /deliberate──▶ Cloudflare Worker ──▶ Anthropic API (key as secret)
   ▲                                │
   └────────── juror lines ─────────┘
```

---

## 1. The Worker

Create a `worker/` directory (separate from the Vite app).

```
worker/
  src/index.ts
  wrangler.toml
  package.json
```

**`worker/wrangler.toml`**

```toml
name = "jury-exe-worker"
main = "src/index.ts"
compatibility_date = "2024-09-23"
compatibility_flags = ["nodejs_compat"]
```

**`worker/src/index.ts`**

```ts
import Anthropic from "@anthropic-ai/sdk";

interface Env {
  ANTHROPIC_API_KEY: string;   // set via: wrangler secret put ANTHROPIC_API_KEY
  ALLOWED_ORIGIN: string;      // e.g. "https://jury-exe.github.io"
}

// The front end sends a compact snapshot of the player's run — never the whole case.
interface DeliberateRequest {
  caseSynopsis: string;
  contradictionsFound: string[];     // human-readable summaries
  confidence: Record<string, number>;
  trustedEvidence: string[];
  flaggedWitnesses: string[];
  jurorCount?: number;               // how many juror lines to return
}

const SYSTEM = `You are simulating a jury deliberation in a fictional mock trial game called Jury.exe.
You are given a summary of what the player (a juror-in-training) noticed during the trial.
Produce short, in-character remarks from OTHER jurors reacting to the evidence and to the
player's observations. Jurors disagree, show bias, and reason from evidence to different
degrees. Keep each line to 1-2 sentences. This is fiction; do not give real legal advice.`;

const schema = {
  type: "object",
  additionalProperties: false,
  properties: {
    jurors: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string" },
          line: { type: "string" },
          leaning: { type: "string", enum: ["guilty", "not_guilty", "undecided"] },
        },
        required: ["name", "line", "leaning"],
      },
    },
  },
  required: ["jurors"],
} as const;

function cors(origin: string) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const headers = cors(env.ALLOWED_ORIGIN);

    if (req.method === "OPTIONS") return new Response(null, { headers });
    const url = new URL(req.url);
    if (req.method !== "POST" || url.pathname !== "/deliberate") {
      return new Response("Not found", { status: 404, headers });
    }

    const body = (await req.json()) as DeliberateRequest;
    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

    const response = await client.messages.create({
      model: "claude-opus-4-8",
      max_tokens: 800,
      system: SYSTEM,
      // effort "low" keeps deliberation snappy for an interactive game.
      output_config: { effort: "low", format: { type: "json_schema", schema } },
      messages: [{ role: "user", content: JSON.stringify(body) }],
    });

    const text = response.content.find((b) => b.type === "text");
    const payload = text && text.type === "text" ? text.text : '{"jurors":[]}';

    return new Response(payload, {
      headers: { ...headers, "Content-Type": "application/json" },
    });
  },
};
```

Install and deploy:

```bash
cd worker
npm install @anthropic-ai/sdk
npm install -D wrangler
npx wrangler secret put ANTHROPIC_API_KEY      # paste the key when prompted — never commit it
npx wrangler deploy                             # prints the *.workers.dev URL
```

Then set `VITE_WORKER_URL` to that URL in the front end's `.env` (copy `.env.example`):

```
VITE_WORKER_URL=https://jury-exe-worker.<your-subdomain>.workers.dev
```

---

## 2. The front-end call

`src/lib/workerClient.ts` already exists. In dev, requests to `/worker/*` are proxied to
`VITE_WORKER_URL` (with `/worker` stripped); in prod they go straight to the Worker URL.
So call it like this:

```ts
import { callWorker } from "../lib/workerClient";

interface JurorLine { name: string; line: string; leaning: "guilty" | "not_guilty" | "undecided"; }

export async function fetchDeliberation(snapshot: DeliberateRequest): Promise<JurorLine[]> {
  try {
    const res = await callWorker<{ jurors: JurorLine[] }>({
      path: "deliberate",
      method: "POST",
      body: snapshot,
    });
    return res.jurors;
  } catch {
    return [];   // fall back to the scene's scriptedLines — never block the game on the API
  }
}
```

The `Deliberation.tsx` component builds the `snapshot` from `GameState` (see the selector
below), calls this, and renders the juror lines. **If the call fails, fall back to
`scene.scriptedLines`.** The AI is an enhancement; a network blip must never soft-lock a
playthrough.

Build the snapshot from a selector so you only send a compact, human-readable summary —
not the whole case, not the answer key:

```ts
// src/store/selectors.ts
export function deliberationSnapshot(state: GameState, caseFile: CaseFile): DeliberateRequest {
  return {
    caseSynopsis: caseFile.synopsis,
    contradictionsFound: state.contradictionsFound.map(id => summarize(id, caseFile)),
    confidence: state.confidence,
    trustedEvidence: state.discoveredEvidence.map(id => evidenceName(id, caseFile)),
    flaggedWitnesses: Object.keys(state.biasFlags).filter(k => state.biasFlags[k]),
    jurorCount: 4,
  };
}
```

---

## 3. Model & cost

- **Default: `claude-opus-4-8`** with `effort: "low"` — highest quality, and low effort
  keeps latency down for interactive dialogue.
- **Cheaper / faster alternatives** if deliberation is called often or you're cost- or
  latency-sensitive: swap the `model` string to **`claude-haiku-4-5`** (fastest, cheapest)
  or **`claude-sonnet-5`** (near-Opus quality, mid cost). This is a one-line change in the
  Worker; the rest of the code is identical. Pick based on your budget — quality vs. cost
  is your call.
- Deliberation is a **once-or-twice-per-playthrough** call, so even Opus is inexpensive
  per session. Set a sensible `max_tokens` (800 is plenty for a handful of short lines).

## 4. Guardrails

- **Never send the `truth` answer key to the Worker** — only what the player has
  actually observed. The snapshot selector above enforces this.
- **CORS is locked to your Pages origin** via `ALLOWED_ORIGIN`. Set it as a Worker var so
  arbitrary sites can't call your Worker on your dime.
- **Rate-limit** if you expose this publicly (Cloudflare's dashboard rate-limiting rules,
  keyed by IP, are enough for a class/demo project).
- The system prompt keeps output in-fiction and declines to give real legal advice.
