<script lang="ts">
  import { QueryClientProvider } from "@tanstack/svelte-query";
  import { Router } from "sv-router";
  import { queryClient } from "../shared/application/queryClient";
  import "../shared/routing/router";
  import "./App.css";
</script>

<QueryClientProvider client={queryClient}>
  <Router />
</QueryClientProvider>
