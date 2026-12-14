import { describe, expect, it } from "vitest";
import type { MeModel } from "../../../shared/domain/me";
import { filterModels } from "./models";

const model = (id: string, name: string): MeModel => ({
  id, external_model_id: id, display_name: name, context_window: null, input_price_per_1m_tokens: null, output_price_per_1m_tokens: null, budgets: [],
});
const list = [model("gpt-4o", "Omni"), model("claude-sonnet", "Claude Sonnet"), model("gemini-pro", "Gemini")];

describe("filterModels", () => {
  it("matches the model id, trimmed and case-insensitive", () => {
    expect(filterModels(list, "  GPT ").map((m) => m.id)).toEqual(["gpt-4o"]);
  });
  it("matches the display name", () => {
    expect(filterModels(list, "sonnet").map((m) => m.id)).toEqual(["claude-sonnet"]);
  });
  it("returns every model for an empty or blank query", () => {
    expect(filterModels(list, "")).toEqual(list);
    expect(filterModels(list, "   ")).toEqual(list);
  });
});
