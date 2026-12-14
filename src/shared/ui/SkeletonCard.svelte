<script lang="ts">
  import SkeletonLines from "./SkeletonLines.svelte";
  import "./Skeleton.css";

  let { lines = 1 }: { lines?: number } = $props();
</script>

<div class="skel-box">
  <span class="skel skel-line"></span>
  <span class="skel skel-value"></span>
  <SkeletonLines {lines} widths={["70%", "45%"]} />
</div>
