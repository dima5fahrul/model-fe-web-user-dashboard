<script lang="ts">
  import type { OrgInfo, OrgUnit } from "../../../shared/domain/org";
  import { unitPath } from "../../../shared/domain/org";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import Icon from "../../../shared/ui/Icon.svelte";
  import { childrenOf, initials, unitCode } from "../domain/hierarchy";
  import { kindName } from "./kindName";
  import ChartNode from "./ChartNode.svelte";

  // One card of the chart and, below it, its children. unit undefined is the company at the top.
  type Props = {
    unit?: OrgUnit; units: OrgUnit[]; org: OrgInfo; selected: string | undefined; closed: Set<string>; opened: Set<string>; disabled: boolean;
    onSelect: (id: string | undefined) => void; onToggleBranch: (key: string) => void; onToggleMore: (key: string) => void; onAdd: (parent: OrgUnit | null) => void;
  };
  let { unit, ...p }: Props = $props();
  const key = $derived(unit?.id ?? "company");
  const children = $derived(childrenOf(p.units, unit?.id));
  const name = $derived(unit?.name ?? p.org.name);
  const open = $derived(!p.closed.has(key));
  const more = $derived(p.opened.has(key));
  const canAdd = $derived(unit?.kind !== "department");
</script>

<li>
  <article class={`chart-card level-${unit?.kind ?? "company"}${p.selected === unit?.id ? " is-selected" : ""}`}>
    <button type="button" class="chart-card-main" aria-pressed={p.selected === unit?.id} onclick={() => p.onSelect(unit?.id)}>
      <span class="chart-card-top"><span class="org-avatar" aria-hidden="true">{initials(name)}</span><span class="org-code">{unitCode(unit)}</span></span>
      <strong>{name}</strong>
      <small>{unit ? `${kindName(unit.kind)} · ${unitPath(p.units, unit.parent_id) || p.org.name}` : kindName("company")}</small>
    </button>
    {#if more}
      <dl class="chart-card-facts">
        <div><dt>{locale.ui("Sub-units")}</dt><dd>{children.length}</dd></div>
        <div><dt>{locale.ui("Active keys")}</dt><dd>{unit ? unit.active_keys : p.org.active_keys}</dd></div>
      </dl>
    {/if}
    <div class="chart-card-foot">
      <button type="button" class="chart-more" aria-expanded={more} onclick={() => p.onToggleMore(key)}><Icon name="chevron" size={12} className={more ? "is-up" : undefined} />{more ? locale.ui("Less") : locale.ui("More")}</button>
      <button type="button" class="chart-view" onclick={() => p.onSelect(unit?.id)}>{locale.ui("View unit")}</button>
    </div>
    {#if children.length > 0}
      <button type="button" class="chart-handle" aria-expanded={open} aria-label={open ? locale.ui("Collapse {name}", { name }) : locale.ui("Expand {name}", { name })} onclick={() => p.onToggleBranch(key)}>{open ? "−" : children.length}</button>
    {:else if canAdd}
      <button type="button" class="chart-handle" disabled={p.disabled} aria-label={locale.ui("Add a unit under {name}", { name })} title={locale.ui("Add a unit under {name}", { name })} onclick={() => p.onAdd(unit ?? null)}>+</button>
    {/if}
  </article>
  {#if open && children.length > 0}<ul>{#each children as c (c.id)}<ChartNode {...p} unit={c} />{/each}</ul>{/if}
</li>
