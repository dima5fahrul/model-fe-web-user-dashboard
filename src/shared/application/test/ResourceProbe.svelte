<script lang="ts">
  import { QueryClientProvider } from "@tanstack/svelte-query";
  import { queryClient } from "../queryClient";
  import { createApiResource, type ApiResource } from "../resource.svelte";

  let { path, onResource }: { path: string | null; onResource?: (r: ApiResource<unknown>) => void } = $props();
  const resource = createApiResource<unknown>(() => path);
  // svelte-ignore state_referenced_locally
  onResource?.(resource);
</script>

<QueryClientProvider client={queryClient}>
  <span data-testid="loading">{String(resource.loading)}</span>
  <span data-testid="data">{JSON.stringify(resource.data)}</span>
  <span data-testid="error">{resource.error ?? ""}</span>
</QueryClientProvider>
