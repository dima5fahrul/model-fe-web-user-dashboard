<script lang="ts">
  import Select from "../Select.svelte";
  let { initial = "", onValueChange = () => {} }: { initial?: string; onValueChange?: (v: string) => void } = $props();
  // svelte-ignore state_referenced_locally
  let value = $state(initial);
</script>

<Select label="Scope" {value} onValueChange={(v) => { value = v; onValueChange(v); }} options={[
  { value: "", label: "Pick one" },
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta", disabled: true },
  { value: "c", label: "Gamma" },
]} />
