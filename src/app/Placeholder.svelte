<script lang="ts">
  // Stand-in for the pages until their own tasks port them. sv-router passes every route
  // component a children snippet (the rest of the tree), so it is rendered too.
  import type { Snippet } from "svelte";
  import type { RouteSnapshot } from "sv-router";

  let { route, children }: { route: RouteSnapshot; children?: Snippet } = $props();
</script>

<p data-placeholder={route.pathname}>{route.pathname}</p>
{@render children?.()}
