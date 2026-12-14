<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { p } from "../../../shared/routing/router";
  import Icon from "../../../shared/ui/Icon.svelte";
  import { createBilling } from "../application/billing.svelte";

  // Warning shown on pages that use the API (keys, playground, home) when the prepaid balance is empty.
  // Renders nothing while loading, on older gateways without /me/billing, or when there is credit left.
  const billing = createBilling();
</script>

{#if billing.data && billing.data.balance_usd <= 0}
  <div class="user-balance-banner" role="alert">
    <Icon name="shieldCheck" size={16} />
    <span>{locale.ui("Your balance is empty. Add credit to keep using the API.")}</span>
    <a href={p("/me/billing")} class="admin-button">{locale.ui("Top up")}</a>
  </div>
{/if}
