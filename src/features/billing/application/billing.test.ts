import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { locale } from "../../../shared/i18n/locale.svelte";
import { personalSource, topUp } from "./billing.svelte";

const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  locale.setLang("en");
});

describe("topUp", () => {
  it("returns the new balance", async () => {
    fetchMock.mockResolvedValue(json({ data: { balance_usd: 142.5 }, error: null }));
    await expect(topUp(personalSource, 100)).resolves.toEqual({ ok: true, value: 142.5 });
  });

  it("shows the translated gateway error", async () => {
    fetchMock.mockResolvedValue(json({ data: null, error: { code: "ME_TOPUP_INVALID_AMOUNT", message: "m" } }, 400));
    locale.setLang("en");
    await expect(topUp(personalSource, 5)).resolves.toEqual({ ok: false, error: "Choose a top-up amount within the allowed range. (ME_TOPUP_INVALID_AMOUNT)" });
  });

  it("falls back to the generic text when the request fails without an API error", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    locale.setLang("en");
    await expect(topUp(personalSource, 50)).resolves.toEqual({ ok: false, error: "Could not save changes. Try again." });
    locale.setLang("id");
    await expect(topUp(personalSource, 50)).resolves.toEqual({ ok: false, error: "Perubahan gagal disimpan. Coba lagi." });
  });
});
