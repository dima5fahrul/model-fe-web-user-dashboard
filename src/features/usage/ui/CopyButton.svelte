<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";

  let { text }: { text: string } = $props();
  let done = $state(false);
  const copy = () => {
    void navigator.clipboard?.writeText(text).then(() => { done = true; window.setTimeout(() => (done = false), 1600); });
  };
</script>

<button type="button" class="admin-button admin-button-secondary admin-button-small" onclick={copy}>{done ? locale.ui("Copied") : locale.ui("Copy")}</button>
