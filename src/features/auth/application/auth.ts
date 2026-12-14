// Sign-in and activation actions used by the auth pages.
import { ApiError } from "../../../shared/data/apiClient";
import { session } from "../../../shared/application/session.svelte";
import { activate, login } from "../data/authRepository";

// The API error code when there is one, otherwise the fallback text (both go through feedback()).
export function errorCode(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.code : fallback;
}

export async function signIn(email: string, password: string, remember: boolean): Promise<void> {
  const { token } = await login(email, password, remember);
  session.signIn(token, remember);
}

export async function activateAccount(token: string, password: string): Promise<string> {
  const user = await activate(token.trim(), password);
  return user.email;
}
