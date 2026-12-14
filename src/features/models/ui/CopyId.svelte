<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import Icon from "../../../shared/ui/Icon.svelte";

  // The model id as one-click copy: this is the exact value an API client sends as "model".
  let { id }: { id: string } = $props();
  let copied = $state(false);
  let timer = 0;
  $effect(() => () => window.clearTimeout(timer));

  async function copy() {
    try { await navigator.clipboard.writeText(id); } catch { /* clipboard may be blocked: the text stays selectable */ }
    copied = true;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => (copied = false), 1500);
  }
</script>

<!-- One line whatever the length: a long id is cut with an ellipsis, shown in full on hover, and copied whole. -->
<button type="button" class="user-copy-id{copied ? ' is-copied' : ''}" onclick={copy} title={id} aria-label="{locale.ui('Copy model ID')}: {id}">
  <code>{id}</code>
  <span class="user-copy-icon" aria-hidden="true"><Icon name={copied ? "check" : "copy"} size={15} /></span>
  <span class="sr-only" aria-live="polite">{copied ? locale.ui("Copied") : ""}</span>
</button>
