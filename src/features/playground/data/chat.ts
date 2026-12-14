// POST /api/v1/me/chat (OpenAI-compatible stream). Plain fetch like the prototype: a reply is not a
// mutation, so it does not mark the query cache stale (the page drops cached reads itself).
import { ApiError } from "../../../shared/data/apiClient";
import { getToken } from "../../../shared/data/token";
import type { ChatRequest, Routed } from "../domain/chat";

export const CHAT_PATH = "/api/v1/me/chat";
export const PROFILE_PATH = "/api/v1/me/profile";

// Calls onDelta with each piece of the answer; onRouted with the model Smart Routing picked.
export async function apiChatStream(body: ChatRequest, onDelta: (piece: string) => void, signal: AbortSignal, onRouted?: (r: Routed) => void): Promise<void> {
  const res = await fetch(CHAT_PATH, {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken() ?? ""}` },
    body: JSON.stringify(body),
  });
  if (!res.ok || !res.body) {
    const err = await res.json().catch(() => null) as { error?: { code?: string; message?: string } } | null;
    throw new ApiError(err?.error?.code ?? "UNKNOWN_ERROR", err?.error?.message ?? "request failed", res.status);
  }
  const routedModel = res.headers.get("X-Modexa-Routed-Model");
  if (routedModel && onRouted) onRouted({ model: routedModel, tier: res.headers.get("X-Modexa-Routed-Tier") ?? "" });
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      try {
        const piece = (JSON.parse(data) as { choices?: { delta?: { content?: string } }[] }).choices?.[0]?.delta?.content;
        if (piece) onDelta(piece);
      } catch { /* partial or non-JSON line */ }
    }
  }
}
