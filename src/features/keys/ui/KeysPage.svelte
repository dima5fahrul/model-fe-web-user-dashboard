<script lang="ts">
  import { ownedCompany } from "../../../shared/domain/me";
  import { navigate } from "../../../shared/routing/router";
  import { createProfile } from "../application/keys.svelte";
  import PersonalKeys from "./PersonalKeys.svelte";
  import SkeletonPage from "../../../shared/ui/SkeletonPage.svelte";

  // A company owner sets up API keys in the company, where they belong to the structure.
  const profile = createProfile();
  const owned = $derived(!!ownedCompany(profile.data));
  $effect(() => {
    if (owned) navigate("/me/company", { replace: true, search: { tab: "keys" } });
  });
</script>

{#if profile.loading && !profile.data}
  <SkeletonPage kind="table" />
{:else if !owned}
  <PersonalKeys />
{/if}
