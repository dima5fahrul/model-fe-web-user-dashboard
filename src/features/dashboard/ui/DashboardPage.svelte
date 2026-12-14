<script lang="ts">
  // Usage first: like the prototype (AccountSummary -> UsageBits), usage.css comes before HomePage.css
  // and user.css (the billing index brings those two, so it comes after). Guarded by src/app/cssOrder.test.ts.
  import { createUsage, createUsageRange, ModelAnalytics, RangeBar, TierPanel, UnavailableNote, UsageKpis } from "../../usage";
  import { EmptyBalanceBanner } from "../../billing";
  import { ownedCompany } from "../../../shared/domain/me";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { p } from "../../../shared/routing/router";
  import Async from "../../../shared/ui/Async.svelte";
  import Icon from "../../../shared/ui/Icon.svelte";
  import type { IconName } from "../../../shared/ui/icons";
  import { createProfile } from "../application/dashboard.svelte";
  import AccountSummary from "./AccountSummary.svelte";
  import "../../../shared/ui/styles/HomePage.css";
  import "../../../shared/ui/styles/user.css";

  const profile = createProfile();
  const owner = $derived(!!ownedCompany(profile.data));
  const r = createUsageRange();
  const usage = createUsage(() => (r.range ? `from=${r.range.from}&to=${r.range.to}` : null));
  const d = $derived(usage.data);
  const shortcuts = $derived.by(() => {
    const ui = locale.ui;
    const list: { to: string; icon: IconName; title: string; note: string }[] = [
      owner
        ? { to: `${p("/me/company")}?tab=keys`, icon: "key", title: ui("Company Management"), note: ui("Keys for your tools and servers.") }
        : { to: p("/me/keys"), icon: "key", title: ui("API keys"), note: ui("Your personal gateway credentials") },
      { to: p("/me/guides"), icon: "puzzle", title: ui("Integration guides"), note: ui("Connect VS Code or another IDE") },
      { to: p("/me/models"), icon: "layers", title: ui("Models & pricing"), note: ui("Find the right balance of capability and cost.") },
    ];
    return list;
  });
</script>

<section class="admin-page home-page dash-page">
  <header class="overview-heading">
    <div>
      <span class="overview-eyebrow">{locale.ui("Workspace insights")}</span>
      <h1>{locale.ui("Welcome back, {name}.", { name: profile.data?.name ?? "" })}</h1>
      <p>{locale.ui("Your models, your balance, all in one place.")}</p>
    </div>
  </header>

  <EmptyBalanceBanner />
  <AccountSummary />
  <RangeBar range={r.range} preset={r.preset} onPreset={r.setPreset} onCustom={r.setCustom} />
  <Async loading={usage.loading && !d} skeleton="page" error={usage.error} onRetry={usage.reload}>
    {#if d}
      {#if !d.available}<UnavailableNote />{/if}
      <UsageKpis data={d} only={["cost", "requests", "tokens", "success"]} />
      {#if d.totals.requests === 0 && d.available}
        <div class="overview-panel user-empty" style="margin-top: var(--space-4);">
          <h2>{locale.ui("No requests in this period yet")}</h2>
          <p>{locale.ui("Send a request with an API key, or widen the date range.")}</p>
          <a href={p("/me/keys")} class="admin-button">{locale.ui("Create an API key")}</a>
        </div>
      {/if}
      {#if d.totals.requests > 0}
        <div class={d.by_tier.length > 0 ? "usage-grid-2" : "usage-grid-1"}>
          <ModelAnalytics data={d} />
          <TierPanel data={d} />
        </div>
      {/if}
    {/if}
  </Async>

  <div class="user-shortcuts">
    {#each shortcuts as s (s.to)}
      <a href={s.to} class="user-shortcut">
        <span class="overview-kpi-icon"><Icon name={s.icon} size={17} /></span>
        <strong>{s.title}</strong>
        <span>{s.note}</span>
      </a>
    {/each}
  </div>
</section>
