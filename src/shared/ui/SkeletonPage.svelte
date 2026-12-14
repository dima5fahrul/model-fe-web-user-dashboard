<script lang="ts">
  import SkeletonCards from "./SkeletonCards.svelte";
  import SkeletonChart from "./SkeletonChart.svelte";
  import SkeletonHeading from "./SkeletonHeading.svelte";
  import SkeletonRegion from "./SkeletonRegion.svelte";
  import SkeletonTable from "./SkeletonTable.svelte";
  import type { SkeletonKind } from "./skeleton";
  import "./Skeleton.css";

  // Whole-page placeholder, also the fallback while a lazy route loads.
  let { kind = "page" }: { kind?: SkeletonKind } = $props();
</script>

<SkeletonRegion className="skel-stack">
  {#if kind === "page"}<SkeletonHeading /><div class="skel-stack"><SkeletonCards /><SkeletonChart /><SkeletonTable rows={4} /></div>{/if}
  {#if kind === "cards"}<div class="skel-stack"><SkeletonCards /><SkeletonChart height={180} /></div>{/if}
  {#if kind === "table"}<SkeletonTable rows={8} />{/if}
  {#if kind === "chart"}<SkeletonChart />{/if}
  {#if kind === "list"}<div class="skel-stack"><SkeletonCards count={3} /><SkeletonTable rows={5} cols={4} /></div>{/if}
</SkeletonRegion>
