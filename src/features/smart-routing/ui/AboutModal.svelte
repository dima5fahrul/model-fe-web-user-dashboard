<script lang="ts">
  import { locale } from "../../../shared/i18n/locale.svelte";
  import Modal from "../../../shared/ui/Modal.svelte";

  let { open, tiers, noBalance, onClose, onCreate }: { open: boolean; tiers: string[]; noBalance: boolean; onClose: () => void; onCreate: () => void } = $props();
  const sub = (i: number) => (i === 0 ? locale.ui("Light model") : i === tiers.length - 1 ? locale.ui("Top model") : locale.ui("Main model"));
</script>

<Modal {open} title={locale.ui("About Smart Routing")} {onClose}>
  <div class="smart-about">
    <span class="smart-badge">{locale.ui("Free")}</span>
    <h3>{locale.ui("Every request goes to the model that fits it best")}</h3>
    <p class="smart-help">{locale.ui("Smart Routing reads each request, judges how demanding it is, and sends it to a model from your own pool. You keep the quality where it matters and stop overpaying for easy questions.")}</p>
    <div class="smart-diagram" aria-label={locale.ui("How a request is routed")}>
      <div class="smart-node">{locale.ui("Your request")}</div>
      <span class="smart-arrow" aria-hidden="true">→</span>
      <div class="smart-node smart-node-main"><strong>{locale.ui("Smart Routing")}</strong><small>{locale.ui("Judges complexity live")}</small></div>
      <span class="smart-arrow" aria-hidden="true">→</span>
      <div class="smart-outs">
        {#each tiers as name, i (name)}<div class="smart-node"><strong>{name}</strong><small>{sub(i)}</small></div>{/each}
      </div>
    </div>
    <ul class="smart-points">
      <li><strong>{locale.ui("Save on cost")}</strong><span>{locale.ui("Easy requests use a cheaper model, so the same work costs less.")}</span></li>
      <li><strong>{locale.ui("Swap your key and go")}</strong><span>{locale.ui("The call format does not change. Use a Smart Routing key and set the model to auto.")}</span></li>
      <li><strong>{locale.ui("You pick the models")}</strong><span>{locale.ui("Routing stays inside your own pool. Nothing outside it is ever used.")}</span></li>
    </ul>
    <p class="smart-intro">{locale.ui("No service fee. You only pay for the models that answer your requests.")}</p>
    <div class="admin-modal-actions">
      <button type="button" class="admin-button admin-button-secondary" onclick={onClose}>{locale.ui("Not now")}</button>
      <button type="button" class="admin-button" disabled={noBalance} onclick={onCreate}>{locale.ui("Create key")}</button>
    </div>
  </div>
</Modal>
