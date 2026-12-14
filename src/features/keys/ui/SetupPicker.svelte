<script lang="ts">
  import type { MeModel, MeSmartClass, MeSmartTier } from "../../../shared/domain/me";
  import { locale } from "../../../shared/i18n/locale.svelte";
  import Select from "../../../shared/ui/Select.svelte";
  import type { SetupState } from "../application/setupState.svelte";
  import TierRows from "./TierRows.svelte";
  import "../../../shared/ui/styles/smart.css";

  // Model setup of a smart key: a preset or one model per tier.
  let { s, classes, tiers, chatModels, name, hint }: { s: SetupState; classes: MeSmartClass[]; tiers: MeSmartTier[]; chatModels: MeModel[]; name: string; hint?: boolean } = $props();
  const classOptions = $derived(classes.map((c) => ({
    value: c.id,
    label: `${locale.label(c.name)}${c.is_default && locale.label(c.name) !== locale.ui("Default") ? ` (${locale.ui("Default")})` : ""}`,
  })));
</script>

<div class="smart-setup">
  <fieldset class="smart-fieldset">
    <legend>{locale.ui("Setup")}</legend>
    <div class="smart-choices">
      <label class="smart-choice"><input type="radio" name={`${name}-setup`} checked={s.setup === "preset"} onchange={() => s.setSetup("preset")} /><strong>{locale.ui("Use a preset")}</strong><small>{locale.ui("Pick a ready-made plan with every tier filled.")}</small></label>
      <label class="smart-choice"><input type="radio" name={`${name}-setup`} checked={s.setup === "custom"} onchange={() => s.setSetup("custom")} /><strong>{locale.ui("Configure yourself")}</strong><small>{locale.ui("Pick a model for each tier.")}</small></label>
    </div>
  </fieldset>
  {#if s.setup === "preset"}
    <Select label={locale.ui("Preset")} value={s.classId} onValueChange={s.setClassPick} options={classOptions} />
  {/if}
  {#if s.setup === "preset" && s.selected?.description}<p class="smart-help">{locale.label(s.selected.description)}</p>{/if}
  <TierRows {s} {tiers} {chatModels} />
  {#if hint}<p class="smart-help">{locale.ui("You can change each tier's model on the key detail page after creation.")}</p>{/if}
</div>
