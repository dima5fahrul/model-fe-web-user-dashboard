<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";

  let { text }: { text?: string } = $props();
</script>

<p class="user-note">{text ?? locale.ui("No activity in this period.")}</p>
