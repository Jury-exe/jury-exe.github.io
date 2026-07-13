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

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return json({ ok: true });
    }

    if (!env.API_KEY?.trim()) {
      return json(
        {
          error: "Missing API_KEY secret. Add it to worker/.dev.vars locally or run npm run worker:secret for Cloudflare.",
        },
        { status: 500 },
      );
    }

    if (url.pathname === "/" && request.method === "GET") {
      return json({ ok: true });
    }

    return json({ error: "Not found" }, { status: 404 });
  },
};
