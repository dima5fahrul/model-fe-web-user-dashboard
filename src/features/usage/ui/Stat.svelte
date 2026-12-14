<script lang="ts">
  import Icon from "../../../shared/ui/Icon.svelte";
  import type { IconName } from "../../../shared/ui/icons";

  let { label, value, note, icon, tone = "green" }: { label: string; value: string; note?: string; icon: IconName; tone?: string } = $props();
</script>

<article class={`overview-kpi-card tone-${tone}`}>
  <div class="overview-kpi-top"><span class="overview-kpi-label">{label}</span><span class="overview-kpi-icon"><Icon name={icon} size={17} /></span></div>
  <div class="overview-kpi-value usage-stat-value" title={value}>{value}</div>
  {#if note !== undefined}<p class="overview-kpi-note" title={note}>{note}</p>{/if}
</article>
