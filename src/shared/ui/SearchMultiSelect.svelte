<script lang="ts" module>
  export interface MultiOption {
    value: string;
    label: string;
    hint?: string; // secondary text, also searched
  }
</script>

<script lang="ts">
  import { locale } from "../i18n/locale.svelte";
  import Icon from "./Icon.svelte";
  import "./Select.css";
  import "./SearchMultiSelect.css";

  // Dropdown with a search box inside and checkboxes, for picking more than
  // one item. With `single` it behaves as a searchable single select.
  let { options, selected, onChange, placeholder, label, single, invalid }: {
    options: MultiOption[];
    selected: string[];
    onChange: (next: string[]) => void;
    placeholder: string;
    label: string;
    single?: boolean; // pick exactly one (customer scope)
    invalid?: boolean;
  } = $props();

  const listId = $props.id();
  let root = $state<HTMLDivElement | null>(null);
  let open = $state(false);
  let query = $state("");
  let debouncedQuery = $state("");

  $effect(() => {
    const next = query;
    const id = window.setTimeout(() => { debouncedQuery = next; }, 200);
    return () => window.clearTimeout(id);
  });

  $effect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (root && !root.contains(e.target as Node)) open = false;
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  });

  const filtered = $derived.by(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => `${o.label} ${o.hint ?? ""}`.toLowerCase().includes(q));
  });

  const byValue = $derived(new Map(options.map((o) => [o.value, o])));

  function toggle(v: string) {
    if (single) {
      onChange([v]);
      open = false;
      return;
    }
    onChange(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v]);
  }

  function onEscape(e: KeyboardEvent) {
    if (e.key === "Escape") open = false;
  }

  function autofocus(node: HTMLElement) {
    node.focus();
  }
</script>

<div class="msel" bind:this={root}>
  <!-- svelte-ignore a11y_role_supports_aria_props_implicit -->
  <button
    type="button"
    class="msel-trigger"
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-controls={listId}
    aria-label={label}
    aria-invalid={invalid || undefined}
    onclick={() => { open = !open; }}
    onkeydown={onEscape}
  >
    {#if selected.length === 0}<span class="msel-placeholder">{placeholder}</span>{:else}<span class="msel-chips">{#each selected as v (v)}<span class="msel-chip"><span>{byValue.get(v)?.label ?? v}</span></span>{/each}</span>{/if}<span class="modexa-select-chevron msel-chevron" aria-hidden="true"><Icon name="chevron" size={16} /></span>
  </button>
  {#if open}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="msel-panel" onkeydown={onEscape}>
      <input
        type="search"
        use:autofocus
        bind:value={query}
        placeholder={locale.ui("Search...")}
        aria-label={locale.ui("Search...")}
      />
      <ul class="msel-list" id={listId} role="listbox" aria-multiselectable={!single}>
        {#if filtered.length === 0}<li class="msel-empty">{locale.ui("No results.")}</li>{/if}
        {#each filtered as o (o.value)}
          {@const on = selected.includes(o.value)}
          <!-- Single: same look as the dashboard's other dropdowns, highlighted row and a check mark, no radio dot. -->
          <li role="option" aria-selected={on}>{#if single}<button type="button" class="modexa-select-item msel-item" data-current={on ? "" : undefined} onclick={() => toggle(o.value)}><span>{o.label}{#if o.hint}{" "}<span class="msel-sub">{o.hint}</span>{/if}</span><span class="modexa-select-indicator">{#if on}<Icon name="check" size={16} />{/if}</span></button>{:else}<label class="msel-option"><input type="checkbox" checked={on} onchange={() => toggle(o.value)} /><span>{o.label}{#if o.hint}{" "}<span class="msel-sub">{o.hint}</span>{/if}</span></label>{/if}</li>
        {/each}
      </ul>
    </div>
  {/if}
</div>
