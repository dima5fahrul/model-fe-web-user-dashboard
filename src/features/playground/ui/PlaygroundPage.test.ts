import { cleanup, fireEvent, render } from "@testing-library/svelte";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { queryClient } from "../../../shared/application/queryClient";
import PlaygroundPage from "./PlaygroundPage.svelte";

// Leaving the playground (unmount) stops the reply in flight, like the prototype's cleanup.
const ok = (data: unknown) => new Response(JSON.stringify({ data, error: null }), { status: 200, headers: { "Content-Type": "application/json" } });
let chatSignal: AbortSignal | null = null;

beforeEach(() => {
  chatSignal = null;
  Element.prototype.scrollIntoView = () => {}; // not implemented by jsdom
  localStorage.setItem("ai_gateway_lang", "en");
  vi.stubGlobal("fetch", vi.fn(async (path: string, init?: RequestInit) => {
    if (path === "/api/v1/me/chat") {
      chatSignal = init?.signal ?? null;
      return new Promise<Response>((_resolve, reject) => chatSignal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError"))));
    }
    if (path === "/api/v1/me/config") return ok({ gateway_base_url: "https://gw", smart_routing_module: false, smart_routing: false });
    if (path === "/api/v1/me/models") return ok([{ id: "m1", external_model_id: "gpt-4o", display_name: "GPT-4o", budgets: [] }]);
    if (path === "/api/v1/me/profile") return ok({ id: "u1", email: "m@acme.test", name: "Mina", customer_id: null, organization: null });
    if (path === "/api/v1/me/billing") return ok({ balance: 10, currency: "USD" });
    return new Response(JSON.stringify({ data: null, error: { code: "NOT_FOUND", message: path } }), { status: 404 });
  }));
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  vi.unstubAllGlobals();
  localStorage.clear();
});

test("unmounting the page aborts the streaming reply", async () => {
  const { container, unmount } = render(PlaygroundPage);
  await vi.waitFor(() => expect(container.querySelector("option[value='gpt-4o']")).not.toBeNull());
  await fireEvent.input(container.querySelector("textarea")!, { target: { value: "hi" } });
  await fireEvent.submit(container.querySelector("form.user-composer-box")!);
  await vi.waitFor(() => expect(chatSignal).not.toBeNull());
  expect(chatSignal!.aborted).toBe(false);
  unmount();
  expect(chatSignal!.aborted).toBe(true);
});
