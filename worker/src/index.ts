export interface Env {
  API_KEY?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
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

interface GeminiGenerateContentResponse {
  candidates?: {
    content?: {
      parts?: {
        text?: string;
      }[];
    };
  }[];
}

interface GeminiFailure {
  model: string;
  status: number;
  detail: string;
}

const DEFAULT_GEMINI_MODEL = "models/gemini-2.5-flash";
const GEMINI_FALLBACK_MODELS = ["models/gemini-2.5-flash-lite", "models/gemini-3.1-flash-lite"];

let cachedWorkingModel: string | undefined;

function normalizeGeminiModel(model: string): string {
  const trimmed = model.trim();
  return trimmed.startsWith("models/") ? trimmed : `models/${trimmed}`;
}

function candidateModels(env: Env): string[] {
  const models = [env.GEMINI_MODEL, cachedWorkingModel, DEFAULT_GEMINI_MODEL, ...GEMINI_FALLBACK_MODELS]
    .filter((model): model is string => Boolean(model?.trim()))
    .map(normalizeGeminiModel);

  return [...new Set(models)];
}

async function callGeminiModel(apiKey: string, model: string, snapshot: unknown) {
  const upstream = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: JSON.stringify(snapshot) }],
          },
        ],
        generationConfig: {
          maxOutputTokens: 900,
          responseMimeType: "application/json",
          temperature: 0.7,
        },
      }),
    },
  );

  const detail = await upstream.text();

  if (!upstream.ok) {
    return { ok: false as const, failure: { model, status: upstream.status, detail } };
  }

  let payload: GeminiGenerateContentResponse;

  try {
    payload = JSON.parse(detail) as GeminiGenerateContentResponse;
  } catch {
    return {
      ok: false as const,
      failure: { model, status: 502, detail: "Gemini response was not valid JSON." },
    };
  }

  const text =
    payload.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim() ?? "";

  if (!text) {
    return {
      ok: false as const,
      failure: { model, status: 502, detail: "Gemini response did not include text." },
    };
  }

  return { ok: true as const, model, text };
}

async function deliberate(request: Request, env: Env, apiKey: string): Promise<Response> {
  const snapshot = await request.json();
  let lastFailure: GeminiFailure | undefined;
  let text = "";

  for (const model of candidateModels(env)) {
    const result = await callGeminiModel(apiKey, model, snapshot);

    if (result.ok) {
      cachedWorkingModel = result.model;
      text = result.text;
      break;
    }

    lastFailure = result.failure;
  }

  if (!text) {
    return json(
      {
        error: `Gemini API ${lastFailure?.status ?? 502}`,
        model: lastFailure?.model,
        detail: lastFailure?.detail ?? "No Gemini model returned usable text.",
      },
      { status: 502 },
    );
  }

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
    // must never hold it: the browser talks to this Worker, this Worker talks to Gemini.
    const apiKey = env.GEMINI_API_KEY?.trim() || env.API_KEY?.trim();

    if (!apiKey) {
      return json(
        {
          error:
            "Missing Gemini API key. Add API_KEY or GEMINI_API_KEY to worker/.dev.vars locally, or set the Worker secret in Cloudflare.",
        },
        { status: 500 },
      );
    }

    if (url.pathname === "/deliberate" && request.method === "POST") {
      return deliberate(request, env, apiKey);
    }

    if (url.pathname === "/" && request.method === "GET") {
      return json({ ok: true });
    }

    return json({ error: "Not found" }, { status: 404 });
  },
};
