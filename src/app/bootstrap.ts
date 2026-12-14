// Startup sequence, split from main.ts so tests can run it against a fresh module graph.
import { mount } from "svelte";
import { installMutationInvalidation } from "../shared/application/queryClient";
import { theme } from "../shared/theme/theme.svelte";
import App from "./App.svelte";

export function bootstrap(target: HTMLElement) {
  theme.applyStoredTheme();
  const app = mount(App, { target });
  installMutationInvalidation();

  // Real-user monitoring loads after the page is idle so it never competes with first paint.
  const startVitals = () => { void import("../shared/data/vitals").then((m) => m.reportVitals()); };
  if ("requestIdleCallback" in window) window.requestIdleCallback(startVitals);
  else setTimeout(startVitals, 2000);

  return app;
}
