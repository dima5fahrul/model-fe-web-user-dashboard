import { afterEach, describe, expect, it, vi } from "vitest";
import { locale } from "./locale.svelte";
import { translateApiError } from "./uiLocale";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  locale.setLang("id");
});

describe("locale", () => {
  it("defaults to id like the prototype", () => {
    expect(locale.lang).toBe("id");
    expect(locale.intlLocale).toBe("id-ID");
  });

  it("persists the language and switches reactively", () => {
    locale.setLang("en");
    expect(localStorage.getItem("ai_gateway_lang")).toBe("en");
    expect(locale.lang).toBe("en");
    expect(locale.intlLocale).toBe("en-US");
    expect(locale.t("nav.logout")).toBe("Log out");
    expect(document.documentElement.lang).toBe("en");
  });

  it("translates ui messages with values", () => {
    expect(locale.ui("30 days")).toBe("30 hari");
    expect(locale.ui("{count} failed", { count: 2 })).toBe("2 gagal");
    expect(locale.t("nav.logout")).toBe("Keluar");
  });

  it("maps api error codes like translateApiError", () => {
    // The prototype appends the code: "<message> (TOKEN_EXPIRED)".
    expect(locale.feedback("TOKEN_EXPIRED")).toBe(translateApiError("id", "TOKEN_EXPIRED"));
    expect(locale.feedback("TOKEN_EXPIRED")).toBe(`${locale.ui("Session expired. Sign in again.")} (TOKEN_EXPIRED)`);
  });
});
