<script lang="ts">
  import type { Snippet } from "svelte";
  import { locale } from "../../../shared/i18n/locale.svelte";

  // One optional limit: a title with an on/off switch, and its input once it is on.
  let { id, title, on, onToggle, help, children }: { id: string; title: string; on: boolean; onToggle: () => void; help?: string; children?: Snippet } = $props();
</script>

<div class={`limit-row${on ? " is-on" : ""}`}>
  <div class="limit-row-head">
    <span id={`${id}-t`} class="limit-row-title">{title} <small>{locale.ui("Optional")}</small></span>
    <button type="button" role="switch" class="admin-switch" aria-checked={on} aria-labelledby={`${id}-t`} onclick={onToggle}></button>
  </div>
  {#if on}<div class="limit-row-body">{@render children?.()}</div>{/if}
  {#if help}<p class="smart-help">{help}</p>{/if}
</div>
