# AI Deliberation (optional, Phase 3)

The deliberation scene is where fellow jurors react to *your* run: the contradictions
you found, the witnesses you trusted, the confidence you built. It has two modes
(`DeliberationScene.mode` in [DATA_MODEL.md](DATA_MODEL.md)):

- **`'scripted'`** - hand-written lines. Ships in the MVP.
- **`'ai'`** - a Cloudflare Worker calls the Gemini API and returns juror dialogue
  generated from the actual game state.

> **Why a Worker and not a direct call?** The Gemini API key must never ship in a static
> front end. Anyone could read it from the bundle. The Worker holds the key as a secret
> and is the only thing that talks to Gemini. The front end talks to the Worker through
> `src/lib/workerClient.ts` and the `/worker` dev proxy in `vite.config.js`.

```text
Browser --POST /deliberate--> Cloudflare Worker --> Gemini API (key as secret)
   ^                                |
   `-------- juror lines -----------'
```

## Worker

The live implementation is [worker/src/index.ts](../worker/src/index.ts). It:

- accepts `POST /deliberate`
- keeps the API key server-side as `API_KEY` or `GEMINI_API_KEY`
- sends only the compact deliberation snapshot, never the answer key
- tries `models/gemini-2.5-flash` first
- falls back to another Flash-family model if Google rejects that model for the current key
- returns `{ "jurors": [{ "name": "...", "line": "...", "leaning": "guilty|not_guilty|undecided" }] }`

Local secrets go in `worker/.dev.vars`:

```ini
API_KEY=your_real_gemini_api_key_here
# GEMINI_MODEL=models/gemini-2.5-flash
```

`GEMINI_MODEL` is optional. Use it when you want to pin or test a specific Gemini model.

## Deploy

For the deployed Cloudflare Worker, set the Gemini key as a Worker secret:

```sh
npm run worker:secret
```

Then deploy the Worker:

```sh
npm run worker:deploy
```

Set `VITE_WORKER_URL` in the Pages/GitHub environment to the deployed Worker URL:

```ini
VITE_WORKER_URL=https://jury-exe-worker.<your-subdomain>.workers.dev
```

`VITE_WORKER_URL` is public. The Gemini key is not.

## Front-End Call

`src/lib/workerClient.ts` already exists. In dev, requests to `/worker/*` are proxied to
the local Worker at `VITE_DEV_WORKER_URL` or `http://localhost:8787`; in prod they go
straight to `VITE_WORKER_URL`.

```ts
import { callWorker } from "../lib/workerClient";

interface JurorLine {
  name: string;
  line: string;
  leaning: "guilty" | "not_guilty" | "undecided";
}

export async function fetchDeliberation(snapshot: unknown): Promise<JurorLine[]> {
  try {
    const res = await callWorker<{ jurors: JurorLine[] }>({
      path: "deliberate",
      method: "POST",
      body: snapshot,
    });
    return res.jurors;
  } catch {
    return [];
  }
}
```

`Deliberation.tsx` builds the snapshot with `deliberationSnapshot(state, caseFile)`. If
the Worker call fails for any reason, the scene falls back to `scene.scriptedLines`. AI is
an enhancement; it must never soft-lock a playthrough.

## Guardrails

- **Never send the `truth` answer key to the Worker.** Send only what the player actually
  observed.
- **Keep the key in the Worker.** Do not put private API keys in Vite `VITE_*` variables.
- **Rate-limit** if the deployed Worker is exposed publicly.
- The system prompt keeps output in-fiction and asks Gemini for strict JSON.
