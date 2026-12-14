<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { formatters } from "../domain/usage";
  import { elementWidth } from "./elementWidth";

  // One shared axis, several lines (average and p95 in the same unit). Null days leave a gap.
  let { dates, series, format, name }: { dates: string[]; series: { id: string; label: string; color: string; values: (number | null)[] }[]; format: (v: number) => string; name: string } = $props();
  const f = $derived(formatters(locale.intlLocale));
  let w = $state(600);
  let idx = $state<number | null>(null);
  const H = 190, L = 52, Rr = 8, T = 10, B = 24;
  const pw = $derived(w - L - Rr);
  const ph = H - T - B;
  const max = $derived(Math.max(...series.flatMap((s) => s.values.map((v) => v ?? 0)), 0) || 1);
  const x = (i: number) => L + (dates.length <= 1 ? pw / 2 : (i / (dates.length - 1)) * pw);
  const y = (v: number) => T + ph - (v / max) * ph;
  const labelEvery = $derived(Math.max(1, Math.ceil(dates.length / Math.max(2, Math.floor(pw / 80)))));
  const path = (vals: (number | null)[]) => vals.map((v, i) => (v == null ? "" : `${i > 0 && vals[i - 1] != null ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`)).join(" ");
  const onMove = (e: MouseEvent & { currentTarget: SVGSVGElement }) => {
    const r = e.currentTarget.getBoundingClientRect();
    idx = Math.max(0, Math.min(dates.length - 1, Math.round(((e.clientX - r.left - L) / pw) * (dates.length - 1))));
  };
</script>

<div>
  <ul class="usage-legend-row" aria-label={locale.ui("Legend")}>{#each series as s (s.id)}<li><i style:background={s.color}></i>{s.label}</li>{/each}</ul>
  <div class="usage-trend" use:elementWidth={(next) => (w = next)}>
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <svg width={w} height={H} role="img" aria-label={name} onmousemove={onMove} onmouseleave={() => (idx = null)}>
      {#each [0, 0.5, 1] as r (r)}
        <g>
          <line x1={L} x2={w - Rr} y1={y(max * r)} y2={y(max * r)} class="usage-grid" />
          <text x={L - 6} y={y(max * r) + 3} text-anchor="end" class="usage-axis">{format(max * r)}</text>
        </g>
      {/each}
      {#each dates as d, i (i)}
        {#if i % labelEvery === 0}<text x={x(i)} y={H - 6} text-anchor="middle" class="usage-axis">{f.day(d)}</text>{/if}
      {/each}
      {#each series as s (s.id)}
        <g>
          <path d={path(s.values)} fill="none" stroke={s.color} stroke-width={2} stroke-linejoin="round" />
          {#if dates.length <= 40}
            {#each s.values as v, i (i)}{#if v != null}<circle cx={x(i)} cy={y(v)} r={2.5} fill={s.color} stroke="var(--bg-elevated)" stroke-width={2} />{/if}{/each}
          {/if}
        </g>
      {/each}
      {#if idx !== null}<line x1={x(idx)} x2={x(idx)} y1={T} y2={T + ph} class="usage-cross" />{/if}
      {#if idx !== null}
        {#each series as s (s.id)}{#if s.values[idx] != null}<circle cx={x(idx)} cy={y(s.values[idx] as number)} r={4.5} fill={s.color} stroke="var(--bg-elevated)" stroke-width={2.5} />{/if}{/each}
      {/if}
    </svg>
    {#if idx !== null}
      <div class="usage-tip usage-tip-list" style:left={`${Math.min(Math.max(x(idx), 80), w - 80)}px`} role="status">
        <span>{f.day(dates[idx], true)}</span>
        {#each series as s (s.id)}<div class="usage-tip-row"><i style:background={s.color}></i><span>{s.label}</span><b>{s.values[idx] == null ? "-" : format(s.values[idx] as number)}</b></div>{/each}
      </div>
    {/if}
  </div>
</div>
