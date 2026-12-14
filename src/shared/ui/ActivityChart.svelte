<script lang="ts">
  import { locale } from "../i18n/locale.svelte";
  import "./styles/HomePage.css";
  import "./styles/user.css";

  // Stacked success/error bars, oldest day first. Dates are shown as the title of each bar.
  let { daily }: { daily: { date: string; requests: number; errors: number }[] } = $props();
  const max = $derived(Math.max(1, ...daily.map((d) => d.requests)));
  const w = $derived(100 / Math.max(1, daily.length));
  const bars = $derived(daily.map((d) => {
    const ok = Math.max(0, d.requests - d.errors);
    return { d, okH: (ok / max) * 36, errH: (d.errors / max) * 36 };
  }));
</script>

<figure class="user-chart">
  <svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={locale.ui("Activity over time")}>
    {#each bars as { d, okH, errH }, i (d.date)}
      <g>
        <title>{`${d.date}: ${d.requests}`}</title>
        <rect class="ok" x={i * w + w * 0.2} y={38 - okH} width={w * 0.6} height={okH} rx="0.6" />
        <rect class="err" x={i * w + w * 0.2} y={38 - okH - errH} width={w * 0.6} height={errH} rx="0.6" />
      </g>
    {/each}
  </svg>
  <figcaption>
    <span><i class="dot ok"></i>{locale.ui("Success")}</span>
    <span><i class="dot err"></i>{locale.ui("Error")}</span>
  </figcaption>
</figure>
