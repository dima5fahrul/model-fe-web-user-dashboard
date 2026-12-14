<script lang="ts">
  import { ownedCompany } from "../../../shared/domain/me";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { p } from "../../../shared/routing/router";
  import Icon from "../../../shared/ui/Icon.svelte";
  import type { IconName } from "../../../shared/ui/icons";
  import { formatters } from "../../usage";
  import { createBilling, createKeys, createOrg, createProfile } from "../application/dashboard.svelte";

  // The four account cards at the top of the dashboard, the same four for individuals and companies.
  const f = $derived(formatters(locale.intlLocale));
  const profile = createProfile();
  const owned = $derived(ownedCompany(profile.data));
  const billing = createBilling();
  const org = createOrg(() => owned?.id ?? null);
  const keys = createKeys(() => !!profile.data && !owned);
  const money = (v: number | undefined) => (v === undefined ? "-" : f.usd(v));

  const cards = $derived.by(() => {
    const ui = locale.ui;
    const b = billing.data;
    const o = org.data?.organization;
    const k = keys.data;
    const list: { id: string; to: string; label: string; value: string; note: string; icon: IconName; tone: string }[] = [
      { id: "balance", to: p("/me/billing"), label: owned ? ui("Company balance") : ui("Current balance"), value: money(b?.balance_usd), note: ui("Top up"), icon: "fileText", tone: "green" },
      { id: "spent", to: p("/me/billing"), label: ui("Total spent"), value: money(b?.total_spent_usd), note: ui("Charged to your balance"), icon: "activity", tone: "amber" },
      { id: "topup", to: p("/me/billing"), label: ui("Total top-up"), value: money(b?.total_topup_usd), note: ui("Billing & top up"), icon: "layers", tone: "lime" },
      owned
        ? { id: "keys", to: `${p("/me/company")}?tab=keys`, label: ui("Active keys"), value: o ? f.n(o.active_keys) : "-", note: ui("Company Management"), icon: "key", tone: "teal" }
        : { id: "keys", to: p("/me/keys"), label: ui("Active keys"), value: k ? f.n(k.filter((x) => x.status === "active").length) : "-", note: ui("API keys"), icon: "key", tone: "teal" },
    ];
    return list;
  });
</script>

<div class="overview-kpi-grid dash-kpis">
  {#each cards as c (c.id)}
    <a href={c.to} class={`overview-kpi-card dash-card tone-${c.tone}`}>
      <div class="overview-kpi-top"><span class="overview-kpi-label">{c.label}</span><span class="overview-kpi-icon"><Icon name={c.icon} size={17} /></span></div>
      <div class="overview-kpi-value">{c.value}</div>
      <p class="overview-kpi-note">{c.note}</p>
    </a>
  {/each}
</div>
