<script lang="ts">
  import type { RouteSnapshot } from "sv-router";
  import { libraryKind } from "../domain/library";
  import LibraryView from "./LibraryView.svelte";
  import "./library.css";

  // One route module for /me/prompts and /me/skills. The prototype has two pages (P:UserPromptsPage,
  // P:UserSkillsPage), so switching between them starts over: {#key} remounts the view per kind.
  let { route }: { route: RouteSnapshot } = $props();
  const kind = $derived(libraryKind(route.pathname));
</script>

{#key kind}<LibraryView {kind} />{/key}
