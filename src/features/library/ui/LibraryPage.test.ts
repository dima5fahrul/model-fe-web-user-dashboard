import { cleanup, fireEvent, render } from "@testing-library/svelte";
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

const ok = (data: unknown) => Promise.resolve(new Response(JSON.stringify({ data, error: null }), { status: 200, headers: { "Content-Type": "application/json" } }));
const entry = (id: string, name: string) => ({ id, name, description: "", tags: [], scope: "platform", version_number: 1, content: `${name} body`, updated_at: "2026-12-01T00:00:00Z" });

describe("switching between prompts and skills", () => {
  it("starts over like the prototype's two pages: search, detail and error are cleared", async () => {
    vi.stubGlobal("fetch", vi.fn((path: string) => {
      if (path === "/api/v1/me/prompts") return ok([entry("p1", "Review")]);
      if (path === "/api/v1/me/prompts/p1") return ok(entry("p1", "Review"));
      if (path === "/api/v1/me/skills") return ok([entry("s1", "Search")]);
      return apiFailure();
    }));
    // jsdom has no modal dialogs.
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) { this.removeAttribute("open"); };
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => Promise.reject(new Error("denied")) } });
    const { container, rerender } = render(LibraryPage, { route: { pathname: "/me/prompts" } as never });
    const search = () => container.querySelector<HTMLInputElement>(".library-toolbar input")!;
    await vi.waitFor(() => expect(container.querySelector(".library-card")).not.toBeNull());
    await fireEvent.input(search(), { target: { value: "rev" } });
    await fireEvent.click(container.querySelector(".library-card")!);
    await vi.waitFor(() => expect(document.querySelector("dialog")?.open).toBe(true));
    await fireEvent.click(document.querySelector<HTMLButtonElement>(".library-detail-actions .admin-button")!);
    await vi.waitFor(() => expect(container.querySelector(".admin-error")).not.toBeNull());

    for (const pathname of ["/me/skills", "/me/prompts"]) {
      await rerender({ route: { pathname } as never });
      await vi.waitFor(() => expect(container.querySelector(".library-card strong")?.textContent).toBe(pathname.endsWith("skills") ? "Search" : "Review"));
      expect(search().value).toBe("");
      expect(document.querySelector("dialog")?.open).toBe(false);
      expect(container.querySelector(".admin-error")).toBeNull();
    }
  });
});

describe("a failed refetch", () => {
  it("empties the list and shows the error, like the prototype", async () => {
    let fail = false;
    vi.stubGlobal("fetch", vi.fn(() => (fail ? apiFailure() : ok([entry("p1", "Review")]))));
    const { container } = render(LibraryPage, { route });
    await vi.waitFor(() => expect(container.querySelector(".library-card")).not.toBeNull());
    fail = true;
    await queryClient.refetchQueries();
    await vi.waitFor(() => expect(container.querySelector(".admin-error")?.textContent).toBe(locale.feedback("SERVICE_UNAVAILABLE")));
    expect(container.querySelector(".library-card")).toBeNull();
    expect(container.querySelector(".user-note")).toBeNull();
  });
});
