<script lang="ts">
  // Lazy stand-in for the /me pages. It must be its own module: when a lazily imported module is
  // also imported statically, the bundler rewrites `() => import(...)` into `Promise.resolve()`, and
  // sv-router (which detects lazy routes by the `() => import(` source text) then renders it as a
  // plain component, which shows nothing.
  import type { RouteSnapshot } from "sv-router";
  import Placeholder from "./Placeholder.svelte";
  // Every prototype /me page pulls these in through UserBits (HomePage.css, user.css); user.css also
  // styles the shell's profile chip. The ported pages import them themselves.
  import "../shared/ui/styles/HomePage.css";
  import "../shared/ui/styles/user.css";

  let { route }: { route: RouteSnapshot } = $props();
</script>

<Placeholder {route} />
