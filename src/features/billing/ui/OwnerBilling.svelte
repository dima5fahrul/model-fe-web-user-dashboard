<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import Async from "../../../shared/ui/Async.svelte";
  import { createOrgOverview, orgBase } from "../application/billing.svelte";
  import CompanyBillingTab from "./CompanyBillingTab.svelte";
  import "../../../shared/ui/styles/org.css";

  // "Billing & top up" for a company owner: the company wallet, shown nowhere else for editing.
  let { orgId }: { orgId: string } = $props();
  const base = $derived(orgBase(orgId));
  const overview = createOrgOverview(() => base);
</script>

<section class="admin-page home-page">
  <header class="overview-heading">
    <div>
      <span class="overview-eyebrow">{locale.ui("Overview")}</span>
      <h1>{locale.ui("Billing & top up")}</h1>
      <p>{locale.ui("The company balance, the same one shown in Company Management.")}</p>
    </div>
  </header>
  <Async loading={overview.loading && !overview.data} skeleton="cards" error={overview.error} onRetry={overview.reload}>
    {#if overview.data}<CompanyBillingTab {base} overview={overview.data} onChanged={() => void overview.reload()} />{/if}
  </Async>
</section>
