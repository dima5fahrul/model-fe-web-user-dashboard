<script lang="ts">
  import "./Skeleton.css";

  let { rows = 6, cols = 5 }: { rows?: number; cols?: number } = $props();
</script>

<div class="skel-table" style="--skel-cols: {cols};">
  {#each { length: rows + 1 }, r (r)}
    <div class="skel-row">
      {#each { length: cols }, c (c)}<span class="skel skel-line" style:width={r === 0 ? "50%" : c === 0 ? "80%" : "60%"}></span>{/each}
    </div>
  {/each}
</div>
