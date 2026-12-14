import { describe, expect, it } from "vitest";
import { parseTags } from "./tags";

describe("tags", () => {
  it("parses", () => expect(parseTags("a, b,, A ")).toEqual(["a", "b"]));
});
