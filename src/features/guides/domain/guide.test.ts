import { describe, expect, it } from "vitest";
import { claudeSnippet, guideSnippet } from "./guide";

describe("guideSnippet", () => {
  it("lists the base URL, a key placeholder, the model and the protocol", () => {
    expect(guideSnippet("https://gw.test/v1", "gpt-4o")).toBe(
      "Base URL: https://gw.test/v1\nAPI key: <YOUR_API_KEY>\nModel: gpt-4o\nProtocol: OpenAI-compatible (chat completions)",
    );
  });
});

describe("claudeSnippet", () => {
  it("drops the /v1 suffix and points every model variable at the model", () => {
    expect(claudeSnippet("https://gw.test/v1/", "m")).toBe([
      "export ANTHROPIC_BASE_URL=https://gw.test",
      "export ANTHROPIC_AUTH_TOKEN=<YOUR_API_KEY>",
      "export ANTHROPIC_MODEL=m",
      "export ANTHROPIC_DEFAULT_SONNET_MODEL=m",
      "export ANTHROPIC_DEFAULT_OPUS_MODEL=m",
      "export ANTHROPIC_DEFAULT_HAIKU_MODEL=m",
      "claude",
    ].join("\n"));
  });
});
