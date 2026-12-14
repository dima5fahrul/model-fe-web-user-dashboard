<script lang="ts">
  import type { MeUsage } from "../../../shared/domain/me";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { formatters, stackedModel, type StackKey } from "../domain/usage";
  import { elementWidth } from "./elementWidth";

  let { days, rows, name }: { days: string[]; rows: NonNullable<MeUsage["daily_by_model"]>; name: string } = $props();
  const f = $derived(formatters(locale.intlLocale));
  let w = $state(600);
  let idx = $state<number | null>(null);
  const model = $derived(stackedModel(days, rows, locale.ui("Other")));
  const H = 220, L = 48, Rr = 8, T = 10, B = 24;
  const pw = $derived(w - L - Rr);
  const ph = H - T - B;
  const totals = $derived(model.perDay.map((m) => [...m.values()].reduce((a, v) => a + v, 0)));
  const max = $derived(Math.max(...totals, 0) || 1);
  const y = (v: number) => T + ph - (v / max) * ph;
  const slot = $derived(pw / Math.max(1, days.length));
  const bw = $derived(Math.max(2, Math.min(28, slot * 0.7)));
  const labelEvery = $derived(Math.max(1, Math.ceil(days.length / Math.max(2, Math.floor(pw / 80)))));
  const cx = (i: number) => L + (i + 0.5) * slot;
  const onMove = (e: MouseEvent & { currentTarget: SVGSVGElement }) => {
    const r = e.currentTarget.getBoundingClientRect();
    idx = Math.max(0, Math.min(days.length - 1, Math.floor((e.clientX - r.left - L) / slot)));
  };
  const segsOf = (i: number): StackKey[] => model.keys.filter((k) => (model.perDay[i].get(k.id) ?? 0) > 0);
  const paths = (i: number) => {
    let acc = 0;
    const segs = segsOf(i);
    return segs.map((k, si) => {
      const v = model.perDay[i].get(k.id) ?? 0;
      const y1 = y(acc + v), y0 = y(acc);
      acc += v;
      const top = si === segs.length - 1, hgt = Math.max(0, y0 - y1);
      const x0 = cx(i) - bw / 2, r = Math.min(3, hgt / 2, bw / 2);
      const d = top
        ? `M${x0} ${y0} V${y1 + r} Q${x0} ${y1} ${x0 + r} ${y1} H${x0 + bw - r} Q${x0 + bw} ${y1} ${x0 + bw} ${y1 + r} V${y0} Z`
        : `M${x0} ${y0} V${y1} H${x0 + bw} V${y0} Z`;
      return { id: k.id, d, color: k.color };
    });
  };
</script>

<div>
  <ul class="usage-legend-row" aria-label={locale.ui("Legend")}>
    {#each model.keys as k (k.id)}<li><i style:background={k.color}></i>{k.label}</li>{/each}
  </ul>
  <div class="usage-trend" use:elementWidth={(next) => (w = next)}>
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <svg width={w} height={H} role="img" aria-label={name} onmousemove={onMove} onmouseleave={() => (idx = null)}>
      {#each [0, 0.5, 1] as r (r)}
        <g>
          <line x1={L} x2={w - Rr} y1={y(max * r)} y2={y(max * r)} class="usage-grid" />
          <text x={L - 6} y={y(max * r) + 3} text-anchor="end" class="usage-axis">{f.compact(max * r)}</text>
        </g>
      {/each}
      {#each days as d, i (d)}
        <g opacity={idx === null || idx === i ? 1 : 0.55}>
          {#each paths(i) as s (s.id)}<path d={s.d} fill={s.color} stroke="var(--bg-elevated)" stroke-width={1} />{/each}
        </g>
      {/each}
      {#each days as d, i (d)}
        {#if i % labelEvery === 0}<text x={cx(i)} y={H - 6} text-anchor="middle" class="usage-axis">{f.day(d)}</text>{/if}
      {/each}
    </svg>
    {#if idx !== null}
      <div class="usage-tip usage-tip-list" style:left={`${Math.min(Math.max(cx(idx), 90), w - 90)}px`} role="status">
        <span>{f.day(days[idx], true)}</span>
        {#each segsOf(idx) as k (k.id)}
          <div class="usage-tip-row"><i style:background={k.color}></i><span>{k.label}</span><b>{f.n(model.perDay[idx].get(k.id) ?? 0)}</b></div>
        {/each}
        <div class="usage-tip-row usage-tip-total"><span>{locale.ui("Total")}</span><b>{f.n(totals[idx])}</b></div>
      </div>
    {/if}
  </div>
</div>
