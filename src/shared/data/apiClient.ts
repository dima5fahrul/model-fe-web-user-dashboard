// Thin fetch wrapper for the gateway API (base path /api/v1, envelope {"data", "error"}).
// No caching here: the query cache lives above this layer.
import { getToken } from "./token";

export class ApiError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

interface Envelope<T> {
  data: T | null;
  error: { code: string; message: string } | null;
}

function abortError(): Error {
  return new DOMException("The request was aborted.", "AbortError");
}

export function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError";
}

// A caller's AbortSignal only detaches that caller from the pending request.
function detach<T>(p: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return p;
  if (signal.aborted) return Promise.reject(abortError());
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(abortError());
    signal.addEventListener("abort", onAbort, { once: true });
    p.then(resolve, reject).finally(() => signal.removeEventListener("abort", onAbort));
  });
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(path, { ...init, headers });
  const body = (await res.json()) as Envelope<T>;

  if (!res.ok || body.error) {
    const code = body.error?.code ?? "UNKNOWN_ERROR";
    const message = body.error?.message ?? `request failed with status ${res.status}`;
    throw new ApiError(code, message, res.status);
  }
  return body.data as T;
}

export function apiGet<T>(path: string, opts: { signal?: AbortSignal } = {}): Promise<T> {
  return detach(request<T>(path), opts.signal);
}

const mutationListeners = new Set<() => void>();

export function onMutationSettled(listener: () => void): () => void {
  mutationListeners.add(listener);
  return () => mutationListeners.delete(listener);
}

// Listeners run even when the mutation fails: the server may have changed anyway.
async function mutate<T>(path: string, init: RequestInit): Promise<T> {
  try {
    return await request<T>(path, init);
  } finally {
    for (const listener of mutationListeners) listener();
  }
}

export function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return mutate<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });
}

export function apiPatch<T>(path: string, body?: unknown): Promise<T> {
  return mutate<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined });
}

export function apiDelete<T>(path: string): Promise<T> {
  return mutate<T>(path, { method: "DELETE" });
}

// Authenticated download of a binary file (the PDF invoice). A plain link cannot send the
// Authorization header, so the file is fetched here and handed over as a Blob.
export async function apiBlob(path: string): Promise<{ blob: Blob; filename: string }> {
  const token = getToken();
  const res = await fetch(path, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) {
    let code = "UNKNOWN_ERROR";
    let message = `request failed with status ${res.status}`;
    try {
      const body = (await res.json()) as Envelope<unknown>;
      code = body.error?.code ?? code;
      message = body.error?.message ?? message;
    } catch { /* not JSON */ }
    throw new ApiError(code, message, res.status);
  }
  const match = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "");
  return { blob: await res.blob(), filename: match?.[1] ?? "invoice.pdf" };
}
