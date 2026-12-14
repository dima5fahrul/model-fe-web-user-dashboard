<script lang="ts">
  import "./Skeleton.css";

  let { lines = 3, widths }: { lines?: number; widths?: string[] } = $props();
</script>

{#each { length: lines }, i (i)}<span class="skel skel-line" style:width={widths?.[i] ?? (i === lines - 1 ? "62%" : "100%")}></span>{/each}
