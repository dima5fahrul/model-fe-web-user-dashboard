<script lang="ts">
  import type { Snippet } from "svelte";

  let { title, children }: { title: string; children: Snippet } = $props();
</script>

<div class="overview-panel usage-grid-1">
  <div class="overview-panel-heading"><h2>{title}</h2></div>
  <div class="viz">{@render children()}</div>
</div>
