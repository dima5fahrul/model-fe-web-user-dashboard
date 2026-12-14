import { cleanup, fireEvent, render } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import { locale } from "../i18n/locale.svelte";
import FormProbe from "./test/FormProbe.svelte";

afterEach(() => { cleanup(); locale.setLang("id"); });

describe("LocalizedForm", () => {
  it("localizes validation messages and follows language switches", async () => {
    locale.setLang("id");
    const { container } = render(FormProbe);
    const form = container.querySelector("form")!;
    const input = container.querySelector("input")!;
    form.checkValidity();
    expect(input.validationMessage).toBe(locale.ui("Required field."));
    expect(input.dataset.localizedInvalid).toBe("true");
    const idMessage = input.validationMessage;

    locale.setLang("en");
    await tick();
    expect(input.validationMessage).toBe(locale.ui("Required field."));
    expect(input.validationMessage).not.toBe(idMessage);

    input.value = "x";
    await fireEvent.input(input);
    expect(input.dataset.localizedInvalid).toBeUndefined();
  });
});
