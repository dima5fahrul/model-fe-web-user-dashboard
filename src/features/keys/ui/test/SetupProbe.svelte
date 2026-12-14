<script lang="ts">
  import type { MeModel, MeSmartClass, MeSmartTier } from "../../../../shared/domain/me";
  import { createSetupState, type SetupState } from "../../application/setupState.svelte";
  import SetupPicker from "../SetupPicker.svelte";

  let { classes, tiers, chatModels, hint, onState }: { classes: MeSmartClass[]; tiers: MeSmartTier[]; chatModels: MeModel[]; hint?: boolean; onState: (s: SetupState) => void } = $props();
  const s = createSetupState(() => classes, () => tiers, () => chatModels);
  // svelte-ignore state_referenced_locally
  onState(s);
</script>

<SetupPicker {s} {classes} {tiers} {chatModels} name="probe" {hint} />
