<script lang="ts">
  import type { MeUsage } from "../../../shared/domain/me";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import Icon from "../../../shared/ui/Icon.svelte";
  import type { IconName } from "../../../shared/ui/icons";
  import { formatters } from "../domain/usage";
  import "./usage.css";

  let { data, only }: { data: MeUsage; only?: string[] } = $props();
  const f = $derived(formatters(locale.intlLocale));
  const cards = $derived.by(() => {
    const ui = locale.ui;
    const t = data.totals;
    const ok = t.requests > 0 ? ((t.requests - t.errors) / t.requests) * 100 : null;
    const all: { id: string; label: string; value: string; note: string; icon: IconName; tone: string }[] = [
      { id: "cost", label: ui("Historical consumption"), value: f.usd(t.cost_usd), note: ui("USD, charged to workspace"), icon: "layers", tone: "green" },
      { id: "requests", label: ui("Request count"), value: f.n(t.requests), note: ui("{count} failed", { count: f.n(t.errors) }), icon: "activity", tone: "teal" },
      { id: "tokens", label: ui("Tokens"), value: f.compact(t.tokens_in + t.tokens_out), note: ui("{input} input, {output} output", { input: f.compact(t.tokens_in), output: f.compact(t.tokens_out) }), icon: "network", tone: "lime" },
      { id: "success", label: ui("Success rate"), value: ok === null ? "-" : f.pct(ok), note: ui("{count} cache read tokens", { count: f.compact(t.tokens_cache_read) }), icon: "shieldCheck", tone: "green" },
      { id: "rpm", label: ui("Average RPM"), value: f.rate(t.avg_rpm), note: ui("Requests per minute"), icon: "route", tone: "amber" },
      { id: "tpm", label: ui("Average TPM"), value: f.compact(t.avg_tpm), note: ui("Tokens per minute"), icon: "cpu", tone: "teal" },
    ];
    return only ? all.filter((c) => only.includes(c.id)) : all;
  });
</script>

<div class="overview-kpi-grid usage-kpis">
  {#each cards as c (c.id)}
    <article class={`overview-kpi-card tone-${c.tone}`}>
      <div class="overview-kpi-top"><span class="overview-kpi-label">{c.label}</span><span class="overview-kpi-icon"><Icon name={c.icon} size={17} /></span></div>
      <div class="overview-kpi-value">{c.value}</div>
      <p class="overview-kpi-note">{c.note}</p>
    </article>
  {/each}
</div>
