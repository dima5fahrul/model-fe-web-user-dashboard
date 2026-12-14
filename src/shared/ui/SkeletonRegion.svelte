<script lang="ts">
  import type { Snippet } from "svelte";
  import { locale } from "../i18n/locale.svelte";
  import "./Skeleton.css";

  // Wrap a group of placeholders so screen readers hear one "Loading..." and the group is flagged
  // aria-busy; the shapes themselves are hidden from them.
  let { children, className }: { children: Snippet; className?: string } = $props();
</script>

<div class={className} aria-busy="true" role="status">
  <span class="sr-only">{locale.ui("Loading...")}</span>
  <div aria-hidden="true">{@render children()}</div>
</div>
