import { describe, expect, it } from "vitest";
import { downloadName, filterLibrary, libraryKind, slug } from "./library";

const items = [
  { name: "Code review", description: "Review a diff", tags: ["engineering", "quality"] },
  { name: "Summarize", description: "Short summary", tags: ["writing"] },
];

describe("filterLibrary", () => {
  it("finds an item by tag", () => {
    expect(filterLibrary(items, "WRITING").map((i) => i.name)).toEqual(["Summarize"]);
  });
  it("keeps everything for an empty needle", () => {
    expect(filterLibrary(items, "  ")).toEqual(items);
  });
  it("matches name and description", () => {
    expect(filterLibrary(items, "diff").map((i) => i.name)).toEqual(["Code review"]);
  });
});

describe("slug", () => {
  it("matches the prototype for spaces and capitals", () => {
    expect(slug("My Great  Prompt v2!")).toBe("my-great-prompt-v2");
    expect(slug("  Hello World  ")).toBe("hello-world");
    expect(slug("!!!")).toBe("item");
  });
  it("names downloads per kind", () => {
    expect(downloadName("skills", "Web Search")).toBe("web-search-SKILL.md");
    expect(downloadName("prompts", "Web Search")).toBe("web-search.md");
  });
});

describe("libraryKind", () => {
  it("reads the kind from the path", () => {
    expect(libraryKind("/app/me/skills")).toBe("skills");
    expect(libraryKind("/me/prompts")).toBe("prompts");
  });
});
