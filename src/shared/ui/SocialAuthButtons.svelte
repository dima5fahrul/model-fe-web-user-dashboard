<script lang="ts">
  import { locale } from "../i18n/locale.svelte";

  const providers = [
    { name: "Google", mark: "G", className: "google" },
    { name: "Apple", mark: "A", className: "apple" },
    { name: "Facebook", mark: "f", className: "facebook" },
  ];

  function showMockAlert(provider: string): void {
    window.alert(`${provider}: ${locale.t("auth.social.mock")}`);
  }
</script>

<div class="auth-divider"><span>{locale.t("auth.social.or")}</span></div>
<div class="auth-social-buttons">
  {#each providers as provider (provider.name)}
    <button type="button" class="auth-social-button" onclick={() => showMockAlert(provider.name)}>
      <span class={`auth-social-mark ${provider.className}`} aria-hidden="true">{provider.mark}</span>
      <span>{provider.name}</span>
    </button>
  {/each}
</div>
