import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, onMutationSettled } from "../../../shared/data/apiClient";
import { chatRequest } from "../domain/chat";
import { apiChatStream } from "./chat";

function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  return new ReadableStream({ start(c) { for (const x of chunks) c.enqueue(enc.encode(x)); c.close(); } });
}

afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); });

const body = chatRequest("auto", [{ role: "user", text: "Halo" }]);

describe("apiChatStream", () => {
  it("joins a line cut across chunks, skips [DONE], reports the routed model, and is not a mutation", async () => {
    localStorage.setItem("ai_gateway_token", "tok");
    const fetchMock = vi.fn(async () => new Response(streamOf(['data: {"choices":[{"de', 'lta":{"content":"Hal"}}]}\n', "data: [DONE]\n"]), {
      status: 200, headers: { "Content-Type": "text/event-stream", "X-Modexa-Routed-Model": "gpt-4o-v1", "X-Modexa-Routed-Tier": "light" },
    }));
    vi.stubGlobal("fetch", fetchMock);
    const settled = vi.fn();
    const off = onMutationSettled(settled);
    const onDelta = vi.fn();
    const onRouted = vi.fn();
    await apiChatStream(body, onDelta, new AbortController().signal, onRouted);
    off();
    expect(onDelta.mock.calls).toEqual([["Hal"]]);
    expect(onRouted).toHaveBeenCalledWith({ model: "gpt-4o-v1", tier: "light" });
    expect(settled).not.toHaveBeenCalled();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/v1/me/chat");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer tok");
    expect(JSON.parse(init.body as string)).toEqual({ model: "auto", stream: true, messages: [{ role: "user", content: "Halo" }] });
  });

  it("turns a non-OK answer into an ApiError with the gateway's code", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ data: null, error: { code: "INSUFFICIENT_BALANCE", message: "no credit" } }), { status: 402 })));
    const err = await apiChatStream(body, () => {}, new AbortController().signal).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).code).toBe("INSUFFICIENT_BALANCE");
    expect((err as ApiError).status).toBe(402);
  });
});
