<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { formatters } from "../domain/usage";
  import { elementWidth } from "./elementWidth";
  import "./usage.css";

  // Crosshair + tooltip trend: a line with a soft area for values, bars for counts.
  let { points, kind, format, name }: { points: { date: string; value: number }[]; kind: "line" | "bar"; format: (v: number) => string; name: string } = $props();
  const f = $derived(formatters(locale.intlLocale));
  let w = $state(600);
  let idx = $state<number | null>(null);
  const H = 180, L = 44, Rr = 8, T = 10, B = 24;
  const pw = $derived(w - L - Rr);
  const ph = H - T - B;
  const max = $derived(Math.max(...points.map((p) => p.value), 0) || 1);
  const x = (i: number) => L + (points.length <= 1 ? pw / 2 : (i / (points.length - 1)) * pw);
  const bw = $derived(Math.max(2, Math.min(24, (pw / Math.max(1, points.length)) * 0.7)));
  const bx = (i: number) => L + ((i + 0.5) / points.length) * pw;
  const px = (i: number) => (kind === "bar" ? bx(i) : x(i));
  const y = (v: number) => T + ph - (v / max) * ph;
  const ticks = $derived([0, 0.5, 1].map((r) => max * r));
  const labelEvery = $derived(Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(pw / 80)))));
  const line = $derived(points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(" "));
  const bar = (i: number, v: number) => {
    const l = bx(i) - bw / 2, r = bx(i) + bw / 2, top = y(v), base = y(0), lip = top + (v > 0 ? 3 : 0);
    return `M${l} ${base} V${lip} Q${l} ${top} ${l + 3} ${top} H${r - 3} Q${r} ${top} ${r} ${lip} V${base} Z`;
  };
  const onMove = (e: MouseEvent & { currentTarget: SVGSVGElement }) => {
    const r = e.currentTarget.getBoundingClientRect();
    const rel = e.clientX - r.left - L;
    const i = kind === "bar" ? Math.floor((rel / pw) * points.length) : Math.round((rel / pw) * (points.length - 1));
    idx = Math.max(0, Math.min(points.length - 1, i));
  };
  const p = $derived(idx === null ? null : points[idx]);
</script>

<div class="usage-trend" use:elementWidth={(next) => (w = next)}>
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <svg width={w} height={H} role="img" aria-label={name} onmousemove={onMove} onmouseleave={() => (idx = null)}>
    {#each ticks as tv (tv)}
      <g>
        <line x1={L} x2={w - Rr} y1={y(tv)} y2={y(tv)} class="usage-grid" />
        <text x={L - 6} y={y(tv) + 3} text-anchor="end" class="usage-axis">{kind === "line" ? format(tv) : f.compact(tv)}</text>
      </g>
    {/each}
    {#each points as pt, i (pt.date)}
      {#if i % labelEvery === 0}<text x={px(i)} y={H - 6} text-anchor="middle" class="usage-axis">{f.day(pt.date)}</text>{/if}
    {/each}
    {#if kind === "line"}
      {#if points.length > 1}<path d={`${line} L${x(points.length - 1)} ${y(0)} L${x(0)} ${y(0)} Z`} class="usage-area" />{/if}
      <path d={line} class="usage-line" />
      {#if points.length <= 40}
        {#each points as pt, i (pt.date)}<circle cx={x(i)} cy={y(pt.value)} r={2.5} class="usage-dot" />{/each}
      {/if}
    {:else}
      {#each points as pt, i (pt.date)}
        <path class="usage-bar" d={bar(i, pt.value)} opacity={idx === null || idx === i ? 1 : 0.5} />
      {/each}
    {/if}
    {#if p && idx !== null}<line x1={px(idx)} x2={px(idx)} y1={T} y2={T + ph} class="usage-cross" />{/if}
    {#if p && idx !== null && kind === "line"}<circle cx={x(idx)} cy={y(p.value)} r={4.5} class="usage-dot hot" />{/if}
  </svg>
  {#if p && idx !== null}
    <div class="usage-tip" style:left={`${Math.min(Math.max(px(idx), 70), w - 70)}px`} role="status">
      <span>{f.day(p.date, true)}</span><b>{format(p.value)}</b>
    </div>
  {/if}
</div>
