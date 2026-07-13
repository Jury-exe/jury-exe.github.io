export type WorkerRequestBody = Record<string, unknown> | unknown[] | string | number | boolean | null;

export interface WorkerCallOptions<TBody extends WorkerRequestBody = WorkerRequestBody> {
  path?: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: TBody;
  headers?: HeadersInit;
}

export async function callWorker<TResponse = unknown, TBody extends WorkerRequestBody = WorkerRequestBody>({
  path = "/",
  method = "GET",
  body,
  headers,
}: WorkerCallOptions<TBody> = {}): Promise<TResponse> {
  const workerUrl = import.meta.env.VITE_WORKER_URL;

  if (!workerUrl) {
    throw new Error("Set VITE_WORKER_URL in .env before calling the Cloudflare Worker.");
  }

  const baseUrl = import.meta.env.DEV ? "/worker" : workerUrl;
  const url = `${baseUrl.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;
  const response = await fetch(url, {
    method,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json") ? await response.json() : await response.text();

  if (!response.ok) {
    throw new Error(`Worker request failed with ${response.status}: ${String(payload)}`);
  }

  return payload as TResponse;
}
