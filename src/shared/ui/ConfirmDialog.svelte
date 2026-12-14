<script lang="ts">
  import { locale } from "../i18n/locale.svelte";
  import Modal from "./Modal.svelte";

  let { open, title, message, confirmLabel, danger, busy, onConfirm, onCancel }: {
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    danger?: boolean;
    busy?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
  } = $props();

  // React's autoFocus focuses on mount without rendering an `autofocus` attribute.
  const focusOnMount = (el: HTMLElement) => { el.focus(); };
</script>

<Modal {open} {title} onClose={onCancel}>
  <p class="admin-modal-message">{message}</p>
  <div class="admin-modal-actions">
    <button type="button" class="admin-button admin-button-secondary" onclick={onCancel} disabled={busy}>
      {locale.t("common.cancel")}
    </button>
    <button
      type="button"
      class={`admin-button${danger ? " admin-button-danger" : ""}`}
      onclick={onConfirm}
      disabled={busy}
      {@attach focusOnMount}
    >
      {confirmLabel}
    </button>
  </div>
</Modal>
