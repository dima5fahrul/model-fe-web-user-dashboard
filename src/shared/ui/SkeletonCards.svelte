<script lang="ts">
  import SkeletonCard from "./SkeletonCard.svelte";
  import "./Skeleton.css";

  let { count = 4 }: { count?: number } = $props();
</script>

<div class="skel-cards" style="--skel-cols: {count};">{#each { length: count }, i (i)}<SkeletonCard />{/each}</div>
