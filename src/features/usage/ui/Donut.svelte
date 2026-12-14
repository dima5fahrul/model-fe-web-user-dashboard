<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { formatters, type Slice } from "../domain/usage";
  import "./usage.css";

  // Ring with a legend. One slice per model; more than eight models fold into "Other".
  let { slices, format, centerLabel }: { slices: Slice[]; format: (v: number) => string; centerLabel: string } = $props();
  const f = $derived(formatters(locale.intlLocale));
  let hot = $state<string | null>(null);
  const R = 44, C = 2 * Math.PI * R;
  const total = $derived(slices.reduce((a, s) => a + s.value, 0));
  const active = $derived(slices.find((s) => s.id === hot));
  const arcs = $derived.by(() => {
    let acc = 0;
    return slices.map((s) => {
      const len = total > 0 ? (s.value / total) * C : 0;
      const gap = slices.length > 1 && len > 3 ? 2 : 0;
      const dash = Math.max(0, len - gap);
      const arc = { s, dasharray: `${dash} ${C - dash}`, offset: -acc };
      acc += len;
      return arc;
    });
  });
  const share = (v: number) => f.pct(total > 0 ? (v / total) * 100 : 0);
</script>

<div class="usage-donut">
  <div class="usage-donut-ring">
    <svg viewBox="0 0 120 120" role="img" aria-label={centerLabel}>
      <circle cx="60" cy="60" r={R} class="usage-donut-track" />
      {#each arcs as { s, dasharray, offset } (s.id)}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <circle cx="60" cy="60" r={R} fill="none" stroke={s.color} stroke-width={hot === s.id ? 20 : 16}
          stroke-dasharray={dasharray} stroke-dashoffset={offset} transform="rotate(-90 60 60)"
          opacity={hot && hot !== s.id ? 0.45 : 1} onmouseenter={() => (hot = s.id)} onmouseleave={() => (hot = null)}>
          <title>{`${s.label}: ${format(s.value)} (${share(s.value)})`}</title>
        </circle>
      {/each}
    </svg>
    <div class="usage-donut-center">
      <strong>{format(active ? active.value : total)}</strong>
      <span>{active ? active.label : centerLabel}</span>
    </div>
  </div>
  <ul class="usage-legend" aria-label={locale.ui("Legend")}>
    {#each slices as s (s.id)}
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <li onmouseenter={() => (hot = s.id)} onmouseleave={() => (hot = null)} class={hot === s.id ? "hot" : ""}>
        <i style:background={s.color}></i>
        <span class="usage-legend-name">{s.label}</span>
        <b>{format(s.value)}</b>
        <small>{share(s.value)}</small>
      </li>
    {/each}
  </ul>
</div>
