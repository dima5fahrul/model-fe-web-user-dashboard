<script lang="ts">
  import type { Snippet } from "svelte";
  import { locale } from "../i18n/locale.svelte";
  import Icon from "./Icon.svelte";
  import { setPortalContainer } from "./portal";

  // Native <dialog> gives focus trapping, Escape to close, and a backdrop for free.
  let { open, title, onClose, children }: {
    open: boolean;
    title: string;
    onClose: () => void;
    children: Snippet;
  } = $props();

  let dialog = $state<HTMLDialogElement | null>(null);
  setPortalContainer(() => dialog);

  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  });
</script>

<dialog
  bind:this={dialog}
  class="admin-modal"
  aria-label={title}
  oncancel={(event) => { event.preventDefault(); onClose(); }}
  onclick={(event) => { if (event.target === dialog) onClose(); }}
>
  {#if open}
    <div class="admin-modal-body">
      <div class="admin-modal-head">
        <h2>{title}</h2>
        <button type="button" class="admin-icon-button" onclick={onClose} aria-label={locale.ui("Close")} title={locale.ui("Close")}>
          <Icon name="close" size={16} />
        </button>
      </div>
      {@render children()}
    </div>
  {/if}
</dialog>
