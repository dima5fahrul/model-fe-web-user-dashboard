<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLFormAttributes } from "svelte/elements";
  import { locale } from "../i18n/locale.svelte";

  type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

  function isControl(target: EventTarget | null): target is Control {
    return target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement;
  }

  // Keep browser constraint validation in the app's language, including after a switch.
  let { children, oninvalidcapture, oninputcapture, ...rest }: HTMLFormAttributes & { children?: Snippet } = $props();
  let form = $state<HTMLFormElement | null>(null);

  function localize(control: Control): void {
    control.setCustomValidity("");
    const validity = control.validity;
    if (validity.valid) {
      delete control.dataset.localizedInvalid;
      return;
    }
    let message = locale.ui("Check this value.");
    if (validity.valueMissing) message = locale.ui("Required field.");
    else if (validity.typeMismatch && control instanceof HTMLInputElement) {
      message = locale.ui(control.type === "email" ? "Enter a valid email address." : "Enter a valid URL.");
    } else if (validity.tooShort && "minLength" in control) {
      message = locale.ui("Use at least {count} characters.", { count: control.minLength });
    }
    control.setCustomValidity(message);
    control.dataset.localizedInvalid = "true";
  }

  $effect(() => {
    void locale.lang;
    form?.querySelectorAll<Control>("[data-localized-invalid]").forEach(localize);
  });

  function onInvalid(event: Event & { currentTarget: EventTarget & HTMLFormElement }): void {
    if (isControl(event.target)) localize(event.target);
    oninvalidcapture?.(event);
  }

  function onInput(event: Event & { currentTarget: EventTarget & HTMLFormElement }): void {
    if (isControl(event.target)) {
      event.target.setCustomValidity("");
      delete event.target.dataset.localizedInvalid;
    }
    oninputcapture?.(event as Parameters<NonNullable<typeof oninputcapture>>[0]);
  }
</script>

<form {...rest} bind:this={form} oninvalidcapture={onInvalid} oninputcapture={onInput}>{@render children?.()}</form>
