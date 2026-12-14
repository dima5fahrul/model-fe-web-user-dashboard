<script lang="ts">
  // Counterpart of React Router's <NavLink>: aria-current="page" on the active link, and its class
  // rules (a function picks the class; a string, or nothing, gets " active" appended when active).
  import type { Snippet } from "svelte";
  import { p, route } from "../../../shared/routing/router";
  import { isNavActive } from "./navLink";

  let {
    to,
    end = false,
    class: className,
    title,
    onclick,
    children,
  }: {
    to: string;
    end?: boolean;
    class?: string | ((state: { isActive: boolean }) => string);
    title?: string;
    onclick?: () => void;
    children: Snippet;
  } = $props();

  const isActive = $derived(isNavActive(route.pathname, to, end));
  const resolvedClass = $derived(
    typeof className === "function" ? className({ isActive }) : [className, isActive ? "active" : null].filter(Boolean).join(" "),
  );
</script>

<a href={p(to as Parameters<typeof p>[0])} class={resolvedClass || undefined} aria-current={isActive ? "page" : undefined} {title} {onclick}>{@render children()}</a>
