<script lang="ts">
  import type { MeKey } from "../../../../shared/domain/me";
  import { limitsDraftFor, type LimitsDraft } from "../../domain/limits";
  import LimitsFields from "../LimitsFields.svelte";

  // Like a page's edit dialog: one key's draft at a time, the fields mounted only while open.
  let { keys, onDraft }: { keys: MeKey[]; onDraft: (d: LimitsDraft) => void } = $props();
  let editing = $state.raw<MeKey | null>(null);
  let draft = $state.raw<LimitsDraft | null>(null);
  const open = (k: MeKey) => { draft = limitsDraftFor(k); editing = k; };
  const change = (d: LimitsDraft) => { draft = d; onDraft(d); };
</script>

{#each keys as k (k.id)}<button type="button" onclick={() => open(k)}>{`edit ${k.id}`}</button>{/each}
<button type="button" onclick={() => (editing = null)}>close</button>
{#if editing && draft}<LimitsFields value={draft} onChange={change} edit={editing} />{/if}
