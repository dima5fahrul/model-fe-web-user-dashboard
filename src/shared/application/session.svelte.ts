// Who is signed in. Signing in or out drops every cached response so one account's data
// never shows under another.
import { clearToken, getToken, onTokenChangedElsewhere, setToken } from "../data/token";
import { isPlatformAdminToken } from "../domain/session";
import { queryClient } from "./queryClient";

function createSession() {
  let token = $state<string | null>(getToken());

  return {
    get token() { return token; },
    get isAuthenticated() { return token !== null; },
    get isPlatformAdmin() { return isPlatformAdminToken(token); },
    signIn(next: string, remember: boolean): void {
      setToken(next, remember);
      queryClient.clear();
      token = next;
    },
    signOut(): void {
      clearToken();
      queryClient.clear();
      token = null;
    },
    // The shell reloads the page on change, so no other account's data stays on screen.
    watchElsewhere(onChange: () => void): () => void {
      return onTokenChangedElsewhere(onChange);
    },
  };
}

export const session = createSession();
