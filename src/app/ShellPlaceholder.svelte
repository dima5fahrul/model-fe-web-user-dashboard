<script lang="ts">
  // Stand-in for the app shell (AppLayout) until Task 7 ports it.
  import type { Snippet } from "svelte";

  let { children }: { children: Snippet } = $props();
</script>

{@render children()}
