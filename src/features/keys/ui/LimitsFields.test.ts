import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MeKey } from "../../../shared/domain/me";
import type { LimitsDraft } from "../domain/limits";
import LimitsProbe from "./test/LimitsProbe.svelte";

// The model list behind the fields answers with no models.
beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ data: [], error: null }), { status: 200, headers: { "Content-Type": "application/json" } })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const key = (id: string, ips: string[]): MeKey => ({
  id, name: id, key_prefix: `mdx_${id}`, status: "active", created_at: "2026-11-01T00:00:00Z", last_used_at: null, expires_at: null,
  quota_usd: null, quota_spent_usd: 0, ip_allowlist: ips, rpm_limit: null, tpm_limit: null, credit_threshold_pct: null, allowed_models: [],
} as unknown as MeKey);
const textarea = () => document.querySelector("textarea") as HTMLTextAreaElement;

describe("LimitsFields IP allowlist", () => {
  it("typing in the textarea updates the draft", async () => {
    const drafts: LimitsDraft[] = [];
    render(LimitsProbe, { keys: [key("a", ["203.0.113.5"])], onDraft: (d: LimitsDraft) => drafts.push(d) });
    await fireEvent.click(screen.getByText("edit a"));
    expect(textarea().value).toBe("203.0.113.5");
    await fireEvent.input(textarea(), { target: { value: "203.0.113.5\n10.0.0.0/8" } });
    expect(drafts.at(-1)!.ips).toBe("203.0.113.5\n10.0.0.0/8");
    expect(textarea().value).toBe("203.0.113.5\n10.0.0.0/8");
  });

  it("reopening for another key shows that key's IPs", async () => {
    render(LimitsProbe, { keys: [key("a", ["203.0.113.5"]), key("b", ["198.51.100.7", "10.10.0.0/16"])], onDraft: () => {} });
    await fireEvent.click(screen.getByText("edit a"));
    await fireEvent.input(textarea(), { target: { value: "1.2.3.4" } });
    await fireEvent.click(screen.getByText("close"));
    await fireEvent.click(screen.getByText("edit b"));
    expect(textarea().value).toBe("198.51.100.7\n10.10.0.0/16");
    await fireEvent.click(screen.getByText("close"));
    await fireEvent.click(screen.getByText("edit a"));
    expect(textarea().value).toBe("203.0.113.5");
  });
});
