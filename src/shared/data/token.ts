import { readStorage, removeStorage, writeStorage } from "./storage";

// "Remember me" keeps the token in localStorage (survives closing the browser). Without it the
// token lives in sessionStorage and ends with the tab.
export const TOKEN_KEY = "ai_gateway_token";

export function getToken(): string | null {
  return readStorage("local", TOKEN_KEY) ?? readStorage("session", TOKEN_KEY);
}

export function setToken(token: string, remember = true): void {
  clearToken();
  writeStorage(remember ? "local" : "session", TOKEN_KEY, token);
}

export function clearToken(): void {
  removeStorage("local", TOKEN_KEY);
  removeStorage("session", TOKEN_KEY);
}

// Another tab signing in or out replaces the stored token under this tab.
export function onTokenChangedElsewhere(handler: () => void): () => void {
  const listener = (e: StorageEvent) => {
    if ((e.key === TOKEN_KEY || e.key === null) && e.newValue !== e.oldValue) handler();
  };
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}
