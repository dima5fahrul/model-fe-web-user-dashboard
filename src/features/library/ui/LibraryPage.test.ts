import { cleanup, render } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { queryClient } from "../../../shared/application/queryClient";
import { locale } from "../../../shared/i18n/locale.svelte";
import LibraryPage from "./LibraryPage.svelte";

// A failed list read shows feedback(code) like the prototype: the API's code, or UNKNOWN_ERROR when the
// request itself failed; the list is then empty and no "nothing published" note is shown.
const route = { pathname: "/me/prompts" } as never;

afterEach(() => {
  cleanup();
  queryClient.clear();
  vi.unstubAllGlobals();
  locale.setLang("id");
});

async function alertFor(lang: "id" | "en", fetchImpl: () => Promise<Response>) {
  locale.setLang(lang);
  vi.stubGlobal("fetch", vi.fn(fetchImpl));
  const { container } = render(LibraryPage, { route });
  await vi.waitFor(() => expect(container.querySelector(".admin-error")).not.toBeNull());
  const alert = container.querySelector(".admin-error")!;
  expect(alert.getAttribute("role")).toBe("alert");
  expect(container.querySelector(".user-note")).toBeNull();
  return alert.textContent;
}

const apiFailure = () => Promise.resolve(new Response(JSON.stringify({ data: null, error: { code: "SERVICE_UNAVAILABLE", message: "x" } }), { status: 503 }));
const networkFailure = () => Promise.reject(new TypeError("Failed to fetch"));

describe("library list load error", () => {
  for (const lang of ["id", "en"] as const) {
    it(`shows feedback(code) of an API error (${lang})`, async () => {
      const text = await alertFor(lang, apiFailure);
      expect(text).toBe(locale.feedback("SERVICE_UNAVAILABLE"));
    });
    it(`shows feedback("UNKNOWN_ERROR") when the request fails (${lang})`, async () => {
      const text = await alertFor(lang, networkFailure);
      expect(text).toBe(locale.feedback("UNKNOWN_ERROR"));
      expect(text).not.toBe(locale.t("common.error.generic"));
    });
  }
});
