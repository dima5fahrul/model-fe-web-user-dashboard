import { describe, expect, it } from "vitest";
import { initialRegisterTab, mailLang, verifyTokenFromHash } from "./auth";

describe("auth domain", () => {
  it("reads the company verify token from the hash", () => {
    expect(verifyTokenFromHash("#verify=abc")).toBe("abc");
    expect(verifyTokenFromHash("verify=abc")).toBe("abc");
    expect(verifyTokenFromHash("")).toBeNull();
  });

  it("opens the company tab only for ?type=company", () => {
    expect(initialRegisterTab("company")).toBe("company");
    expect(initialRegisterTab(null)).toBe("individual");
    expect(initialRegisterTab("x")).toBe("individual");
  });

  it("mails in id or en", () => {
    expect(mailLang("en")).toBe("en");
    expect(mailLang("id")).toBe("id");
  });
});
