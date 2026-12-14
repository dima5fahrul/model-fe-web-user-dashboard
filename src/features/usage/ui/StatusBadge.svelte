<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";

  let { status }: { status: string } = $props();
</script>

<span class={`admin-badge ${status === "success" ? "admin-badge-active" : "admin-badge-disabled"}`}>{locale.label(status)}</span>
