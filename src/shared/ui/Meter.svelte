<script lang="ts">
  import "./styles/HomePage.css";
  import "./styles/user.css";

  let { used, limit }: { used: number; limit: number } = $props();
  const pct = $derived(limit > 0 ? Math.min(100, (used / limit) * 100) : 0);
</script>

<div class="user-meter" role="progressbar" aria-valuemin={0} aria-valuemax={limit} aria-valuenow={used}>
  <span class={pct >= 90 ? "high" : ""} style:width={`${pct}%`}></span>
</div>
