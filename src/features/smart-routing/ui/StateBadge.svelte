<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import type { KeyState } from "../../keys";

  let { state: kind }: { state: KeyState } = $props();
  const text = $derived(kind === "active" ? locale.ui("Active") : kind === "expired" ? locale.ui("Expired") : kind === "quota" ? locale.ui("Quota reached") : locale.ui("Revoked"));
</script>

<span class={`admin-badge ${kind === "active" ? "admin-badge-active" : "admin-badge-disabled"}`}>{text}</span>
