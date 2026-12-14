// Route hooks. Counterpart of the prototype's RequireAuth: no token means no point rendering a page
// that will just 401 on its first fetch. Token validity is still decided by the gateway.
import { session } from "../application/session.svelte";
import { navigate } from "./router";

// Function declarations (not consts) so routes.ts can reference them during the router <-> routes import cycle.
export function requireAuth(): void {
  if (!session.isAuthenticated) throw navigate("/login", { replace: true });
}

export function redirectToMe(): void {
  throw navigate("/me", { replace: true });
}
