export interface Env {
  API_KEY?: string;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(data: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(data), {
    ...init,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders,
      ...init.headers,
    },
  });
}

/**
 * The jurors argue with what the PLAYER saw. The snapshot the browser sends contains no
 * answer key (see selectors.deliberationSnapshot) — this prompt must not invent one, or
 * the AI would spoil a case the trial evidence deliberately cannot prove.
 */
const SYSTEM = `You are running the jury room in a courtroom game about reasonable doubt.

You will receive a JSON snapshot of what one juror (the player) actually observed at trial:
the contradictions they caught, the exhibits they hold, the timeline they built, and the
other jurors' names and leanings.

Write one line of dialogue for each of the other jurors, reacting to THIS player's case.
Rules:
- Argue only from what is in the snapshot. Never invent evidence, and never claim to know
  who really committed the crime — nobody in that room knows.
- Stay in character with each juror's leaning.
- A juror who is losing an argument concedes ground grudgingly, not instantly.
- One or two sentences each. Spoken dialogue, no stage directions, no quotation marks.

Respond with JSON only, in exactly this shape:
{"jurors":[{"name":"...","line":"...","leaning":"guilty|not_guilty|undecided"}]}`;

interface JurorLine {
  name: string;
  line: string;
  leaning: "guilty" | "not_guilty" | "undecided";
}

async function deliberate(request: Request, apiKey: string): Promise<Response> {
  const snapshot = await request.json();

  const upstream = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "anthropic-version": "2023-06-01",
      "x-api-key": apiKey,
    },
    body: JSON.stringify({
      model: "claude-sonnet-5",
      max_tokens: 900,
      system: SYSTEM,
      messages: [{ role: "user", content: JSON.stringify(snapshot) }],
    }),
  });

  if (!upstream.ok) {
    const detail = await upstream.text();
    return json({ error: `Anthropic API ${upstream.status}`, detail }, { status: 502 });
  }

  const payload = (await upstream.json()) as { content?: { type: string; text?: string }[] };
  const text = payload.content?.find((block) => block.type === "text")?.text ?? "";

  // The model was asked for bare JSON, but a stray prose wrapper must not 500 the game —
  // the browser falls back to the scripted jury room on any failure here.
  try {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    const parsed = JSON.parse(text.slice(start, end + 1)) as { jurors?: JurorLine[] };
    return json({ jurors: parsed.jurors ?? [] });
  } catch {
    return json({ error: "Could not parse the model's reply." }, { status: 502 });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return json({ ok: true });
    }

    // The key lives here and only here. A static front end is readable by anyone, so it
    // must never hold it: the browser talks to this Worker, this Worker talks to Anthropic.
    if (!env.API_KEY?.trim()) {
      return json(
        {
          error:
            "Missing API_KEY secret. Add it to worker/.dev.vars locally or run npm run worker:secret for Cloudflare.",
        },
        { status: 500 },
      );
    }

    if (url.pathname === "/deliberate" && request.method === "POST") {
      return deliberate(request, env.API_KEY);
    }

    if (url.pathname === "/" && request.method === "GET") {
      return json({ ok: true });
    }

    return json({ error: "Not found" }, { status: 404 });
  },
};
