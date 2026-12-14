<script lang="ts">
  import SearchMultiSelect from "../SearchMultiSelect.svelte";
  let { onChange, single = false }: { onChange: (v: string[]) => void; single?: boolean } = $props();
  let selected = $state<string[]>([]);
</script>

<SearchMultiSelect label="Models" placeholder="Choose" {single} {selected} onChange={(v) => { selected = v; onChange(v); }} options={[
  { value: "gpt", label: "GPT", hint: "openai" },
  { value: "claude", label: "Claude", hint: "anthropic" },
  { value: "gemini", label: "Gemini" },
]} />
