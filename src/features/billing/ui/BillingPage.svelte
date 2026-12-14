<script lang="ts">
  import { ownedCompany } from "../../../shared/domain/me";
  import SkeletonPage from "../../../shared/ui/SkeletonPage.svelte";
  import { createProfile } from "../application/billing.svelte";
  import OwnerBilling from "./OwnerBilling.svelte";
  import PersonalBilling from "./PersonalBilling.svelte";
  import "../../../shared/ui/styles/user.css";

  // A company owner pays from the company wallet, everyone else from their own balance.
  const profile = createProfile();
  const owned = $derived(ownedCompany(profile.data));
</script>

{#if profile.loading && !profile.data}
  <SkeletonPage kind="cards" />
{:else if owned}
  <OwnerBilling orgId={owned.id} />
{:else}
  <PersonalBilling />
{/if}
