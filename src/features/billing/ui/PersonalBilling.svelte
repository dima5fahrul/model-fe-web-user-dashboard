<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import Async from "../../../shared/ui/Async.svelte";
  import { createBilling, personalSource } from "../application/billing.svelte";
  import BillingView from "./BillingView.svelte";

  const billing = createBilling();
  const b = $derived(billing.data);
</script>

<section class="admin-page home-page">
  <header class="overview-heading">
    <div>
      <span class="overview-eyebrow">{locale.ui("Overview")}</span>
      <h1>{locale.ui("Billing & top up")}</h1>
      <p>{locale.ui("Pay as you go: add credit, and each request is deducted from your balance.")}</p>
    </div>
    {#if b?.demo_mode}<span class="bill-demo">{locale.ui("DEMO MODE")}</span>{/if}
  </header>

  <Async loading={billing.loading && !b} error={billing.error} onRetry={billing.reload} skeleton="cards">
    {#if b}
      {#if b.balance_usd <= 0}<div class="user-balance-banner" role="alert"><span>{locale.ui("Your balance is empty. Add credit to keep using the API.")}</span></div>{/if}
      {#if b.balance_usd > 0 && b.low_balance}<div class="user-balance-banner" role="status"><span>{locale.ui("Your balance is running low. Top up soon so your API keys keep working.")}</span></div>{/if}
      <BillingView balance={b.balance_usd} totalTopup={b.total_topup_usd} totalSpent={b.total_spent_usd} balanceLabel={locale.ui("Current balance")}
        topup={{ demo: b.demo_mode, min: b.min_topup_usd, max: b.max_topup_usd }}
        source={personalSource} onChanged={() => void billing.reload()} />
    {/if}
  </Async>
</section>
