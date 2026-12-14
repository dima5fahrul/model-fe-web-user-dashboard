<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import type { OrgOverview } from "../../../shared/domain/org";
  import { companySource } from "../application/billing.svelte";
  import BillingView from "./BillingView.svelte";

  let { base, overview, onChanged }: { base: string; overview: OrgOverview; onChanged: () => void } = $props();
  const o = $derived(overview.organization);
  const source = $derived(companySource(base));
</script>

<BillingView balance={o.balance_usd} totalTopup={o.balance_usd + o.spent_usd} totalSpent={o.spent_usd} balanceLabel={locale.ui("Company balance")}
  topup={{ demo: overview.demo_topup, min: overview.min_topup_usd, max: overview.max_topup_usd, bulk: true, disabled: o.status !== "active" }}
  {source} {onChanged} />
