// Connection snippets of the integration guides.

export type GuideTab = "ide" | "vscode" | "claude";

// Values for any OpenAI-compatible tool.
export const guideSnippet = (baseUrl: string, model: string): string =>
  `Base URL: ${baseUrl}\nAPI key: <YOUR_API_KEY>\nModel: ${model}\nProtocol: OpenAI-compatible (chat completions)`;

// Claude Code wants the gateway origin without the /v1 suffix.
export const claudeSnippet = (baseUrl: string, model: string): string => [
  `export ANTHROPIC_BASE_URL=${baseUrl.replace(/\/v1\/?$/, "")}`,
  "export ANTHROPIC_AUTH_TOKEN=<YOUR_API_KEY>",
  `export ANTHROPIC_MODEL=${model}`,
  `export ANTHROPIC_DEFAULT_SONNET_MODEL=${model}`,
  `export ANTHROPIC_DEFAULT_OPUS_MODEL=${model}`,
  `export ANTHROPIC_DEFAULT_HAIKU_MODEL=${model}`,
  "claude",
].join("\n");
