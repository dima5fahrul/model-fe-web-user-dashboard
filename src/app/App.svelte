<script lang="ts">
  import { QueryClientProvider } from "@tanstack/svelte-query";
  import { Router } from "sv-router";
  import { queryClient } from "../shared/application/queryClient";
  import "../shared/routing/router";
</script>

<QueryClientProvider client={queryClient}>
  <Router />
</QueryClientProvider>
