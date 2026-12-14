<script lang="ts">
  import { createUsageRange, type UsageRange } from "../usageRange.svelte";

  let { onRange }: { onRange: (r: UsageRange) => void } = $props();
  const r = createUsageRange();
  // svelte-ignore state_referenced_locally
  onRange(r);
</script>

<span data-testid="range">{r.preset} {r.range ? `${r.range.from}..${r.range.to}` : "none"}</span>
