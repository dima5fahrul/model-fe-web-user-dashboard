import { describe, expect, it, vi } from "vitest";
import { markCacheStale } from "../../../shared/application/queryClient";
import { ApiError } from "../../../shared/data/apiClient";
import { createProfile as sharedProfile } from "../../../shared/application/profile.svelte";
import { createChat, createProfile } from "./chat.svelte";

vi.mock("../../../shared/application/queryClient", async (orig) => ({
  ...(await orig<typeof import("../../../shared/application/queryClient")>()),
  markCacheStale: vi.fn(),
}));

describe("createChat", () => {
  it("streams the reply into the last turn with the routed model", async () => {
    const chat = createChat(async (_b, onDelta, _s, onRouted) => { onRouted?.({ model: "gpt", tier: "light" }); onDelta("Ha"); onDelta("lo"); });
    await chat.send("auto", "hi");
    expect(chat.thread).toEqual([{ role: "user", text: "hi" }, { role: "bot", text: "Halo", routed: { model: "gpt", tier: "light" } }]);
    expect(chat.busy).toBe(false);
  });

  it("drops the empty reply and keeps the error code on failure", async () => {
    const chat = createChat(async () => { throw new ApiError("INSUFFICIENT_BALANCE", "x", 402); });
    await chat.send("m", "hi");
    expect(chat.thread).toEqual([{ role: "user", text: "hi" }]);
    expect(chat.error).toBe("INSUFFICIENT_BALANCE");
  });

  it("stays silent when aborted (leaving the page)", async () => {
    const chat = createChat((_b, _d, signal) => new Promise((_r, reject) => signal.addEventListener("abort", () => reject(new DOMException("a", "AbortError")))));
    const sent = chat.send("m", "hi");
    chat.abort();
    await sent;
    expect(chat.error).toBeNull();
    expect(chat.busy).toBe(false);
  });

  it("reads the avatar's profile through the shared profile loader", () => {
    expect(createProfile).toBe(sharedProfile);
  });

  it("marks cached reads stale after a reply (it spent balance), and after a failed one", async () => {
    vi.mocked(markCacheStale).mockClear();
    await createChat(async (_b, onDelta) => { onDelta("ok"); }).send("m", "hi");
    expect(markCacheStale).toHaveBeenCalledTimes(1);
    await createChat(async () => { throw new ApiError("X", "x", 500); }).send("m", "hi");
    expect(markCacheStale).toHaveBeenCalledTimes(2);
  });
});
