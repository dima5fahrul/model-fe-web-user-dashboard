<script lang="ts">
  import "./usage.css";

  let { rows, format }: { rows: { id: string; label: string; value: number; note?: string; color: string }[]; format: (v: number) => string } = $props();
  const max = $derived(Math.max(1, ...rows.map((r) => r.value)));
</script>

<ol class="usage-bars">
  {#each rows as r, i (r.id)}
    <li>
      <span class="usage-bars-rank">{i + 1}</span>
      <div class="usage-bars-body">
        <div class="usage-bars-top"><span class="usage-bars-name" title={r.label}>{r.label}</span><b>{format(r.value)}</b></div>
        <div class="usage-bars-track"><span style:width={`${(r.value / max) * 100}%`} style:background={r.color}></span></div>
        {#if r.note}<small>{r.note}</small>{/if}
      </div>
    </li>
  {/each}
</ol>
