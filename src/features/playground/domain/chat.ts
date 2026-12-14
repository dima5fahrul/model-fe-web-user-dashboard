// Chat turns of the playground and the request body sent to the gateway.

// routed: which model Smart Routing chose for this reply (model "auto" only).
export interface Turn { role: "user" | "bot"; text: string; routed?: Routed }
export interface Routed { model: string; tier: string }
export interface ChatRequest { model: string; stream: true; messages: { role: "user" | "assistant"; content: string }[] }

export const AUTO = "auto";

export const chatRequest = (model: string, turns: Turn[]): ChatRequest => ({
  model,
  stream: true,
  messages: turns.map((t) => ({ role: t.role === "user" ? "user" : "assistant", content: t.text })),
});

// Model shown in the picker: the user's pick, else Smart Routing's "auto", else the first chat model.
export const defaultModel = (picked: string, smartOn: boolean, firstId: string | undefined): string =>
  picked || (smartOn ? AUTO : "") || firstId || "";
