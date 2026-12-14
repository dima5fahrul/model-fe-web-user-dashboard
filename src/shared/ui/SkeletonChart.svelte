<script lang="ts">
  import "./Skeleton.css";

  let { height = 220 }: { height?: number } = $props();
</script>

<div class="skel-box"><span class="skel skel-line" style="width: 30%; margin-bottom: 16px;"></span><span class="skel skel-chart" style="--skel-h: {height}px;"></span></div>
