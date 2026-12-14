import { describe, expect, it } from "vitest";
import { chatRequest, defaultModel } from "./chat";

describe("chatRequest", () => {
  it("maps bot turns to the assistant role", () => {
    expect(chatRequest("m", [{ role: "user", text: "a" }, { role: "bot", text: "b" }]).messages).toEqual([{ role: "user", content: "a" }, { role: "assistant", content: "b" }]);
  });
});

describe("defaultModel", () => {
  it("prefers the pick, then auto when Smart Routing is on, then the first model", () => {
    expect(defaultModel("x", true, "m")).toBe("x");
    expect(defaultModel("", true, "m")).toBe("auto");
    expect(defaultModel("", false, "m")).toBe("m");
    expect(defaultModel("", false, undefined)).toBe("");
  });
});
