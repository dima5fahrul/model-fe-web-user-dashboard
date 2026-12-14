<script lang="ts">
  import { searchParams } from "sv-router";
  import { ownedCompany } from "../../../shared/domain/me";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { navigate } from "../../../shared/routing/router";
  import { searchParam } from "../../../shared/routing/searchParam.svelte";
  import SegmentedTabs from "../../../shared/ui/SegmentedTabs.svelte";
  import Async from "../../../shared/ui/Async.svelte";
  import { createOverview, createProfile, orgBase, tabFrom, TABS, type Tab } from "../application/company.svelte";
  import CompanyKeysTab from "./CompanyKeysTab.svelte";
  import HierarchyTab from "./HierarchyTab.svelte";
  import { usdFormat } from "./usd";
  import "../../../shared/ui/styles/org.css";

  const tabParam = searchParam("tab");
  const profile = createProfile();
  const owned = $derived(ownedCompany(profile.data));
  const base = $derived(owned ? orgBase(owned.id) : null);
  const overview = createOverview(() => base);
  const tab = $derived(tabFrom(tabParam.value));
  const org = $derived(overview.data?.organization);
  const usd = $derived(usdFormat(locale.intlLocale));
  const names = $derived<Record<Tab, string>>({ overview: locale.ui("Overview"), keys: locale.ui("API keys"), structure: locale.ui("Structure") });
  const suspended = $derived(org?.status === "suspended");
  // Billing lives in one place, "Billing & top up"; old links to the removed tab go there.
  const toBilling = $derived(tabParam.value === "billing");
  $effect(() => {
    if (toBilling) navigate("/me/billing", { replace: true });
  });
  // Like the prototype's setParams: a new history entry, only ?tab= kept.
  function setTab(t: Tab) {
    if (t === "structure") searchParams.delete("tab");
    else searchParams.set("tab", t);
  }
</script>

{#if !toBilling}
  <section class="admin-page home-page">
    <header class="overview-heading">
      <div>
        <span class="overview-eyebrow">{locale.ui("Company Management")}</span>
        <h1>{org?.name ?? owned?.name ?? locale.ui("Company")}</h1>
        <p>{locale.ui("Your organisation, its keys and its balance.")}</p>
      </div>
    </header>
    {#if profile.data && !owned}<div class="overview-panel user-empty"><p>{locale.ui("This page is for company owners.")}</p></div>{/if}
    {#if suspended}<div class="user-balance-banner" role="alert"><span>{locale.ui("This company account is suspended.")}</span></div>{/if}
    {#if owned && base}
      <div class="org-tabs-row">
        <SegmentedTabs label={locale.ui("Company")} value={tab} onChange={setTab} options={TABS.map((t) => ({ value: t, text: names[t] }))} />
      </div>
      <Async loading={overview.loading && !overview.data} skeleton="cards" error={overview.error} onRetry={overview.reload}>
        {#if overview.data && org}
          {#if tab === "overview"}
            <div class="org-stack">
              <div class="org-stats">
                {#each [[locale.ui("Company balance"), usd(org.balance_usd)], [locale.ui("Total spent"), usd(org.spent_usd)], [locale.ui("Active keys"), String(org.active_keys)]] as [label, value] (label)}
                  <div class="overview-panel"><span class="user-muted">{label}</span><strong>{value}</strong></div>
                {/each}
              </div>
              <div class="overview-panel">
                <h3>{locale.ui("Company details")}</h3>
                <dl class="org-details">
                  <div><dt>{locale.ui("Company name")}</dt><dd>{org.name}</dd></div>
                  <div><dt>{locale.ui("Company address")}</dt><dd>{org.address}</dd></div>
                  <div><dt>{locale.ui("Person in charge")}</dt><dd>{org.pic_name}</dd></div>
                  <div><dt>{locale.ui("Phone of the person in charge")}</dt><dd>{org.pic_phone}</dd></div>
                </dl>
              </div>
            </div>
          {/if}
          {#if tab === "keys"}<CompanyKeysTab {base} balance={org.balance_usd} {suspended} />{/if}
          {#if tab === "structure"}<HierarchyTab {base} {org} onShowAllKeys={() => setTab("keys")} onKeysChanged={() => { void overview.reload(); }} />{/if}
        {/if}
      </Async>
    {/if}
  </section>
{/if}
