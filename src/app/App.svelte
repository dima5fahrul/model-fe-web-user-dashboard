<script lang="ts">
  import { QueryClientProvider } from "@tanstack/svelte-query";
  import { Router } from "sv-router";
  import { queryClient } from "../shared/application/queryClient";
  // Global CSS, in the order of the prototype's main CSS chunk (everything statically reachable from
  // P:main.tsx: App.css, the shell, the eager Login/Register pages and their components).
  import "./App.css";
  import "../shared/ui/Skeleton.css";
  // The router brings the routes and the shell (AppLayout.css) in here. Importing the shell directly
  // would evaluate it before the routes and break the shell -> router -> routes cycle.
  import "../shared/routing/router";
  import "../shared/ui/styles/admin.css";
  import "../shared/ui/styles/LoginPage.css";
  import "../shared/ui/SegmentedTabs.css";
</script>

<QueryClientProvider client={queryClient}>
  <Router />
</QueryClientProvider>
