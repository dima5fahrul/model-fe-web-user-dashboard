<script lang="ts">
  import { unitPath } from "../../../shared/domain/org";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import { createUnits } from "../application/company.svelte";
  import OrgKeys from "./OrgKeys.svelte";

  // Every key of the company in one place; a new key can be put in any unit.
  let { base, balance, suspended }: { base: string; balance: number; suspended: boolean } = $props();
  const unitsRes = createUnits(() => base);
  const units = $derived(unitsRes.data ?? []);
</script>

<div class="org-stack">
  <p class="user-note">{locale.ui("Keys for your tools and servers. Their usage is deducted from the company balance.")}</p>
  <OrgKeys {base} {units}
    describe={(k) => unitPath(units, k.org_unit_id) || locale.ui("No unit")}
    blocked={suspended ? locale.ui("This company account is suspended.") : balance <= 0 ? locale.ui("The company balance is empty. Top up to create an API key.") : undefined} />
</div>
