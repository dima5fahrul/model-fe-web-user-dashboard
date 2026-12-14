import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SelectProbe from "./test/SelectProbe.svelte";
import SelectInModalProbe from "./test/SelectInModalProbe.svelte";

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) { this.removeAttribute("open"); };
});
afterEach(() => cleanup());

const highlighted = () => document.querySelector(".modexa-select-item[data-highlighted]")?.textContent;

describe("Select", () => {
  it("renders the Radix trigger with data-placeholder for an empty value", () => {
    render(SelectProbe);
    const trigger = screen.getByRole("combobox");
    expect(trigger.getAttribute("data-state")).toBe("closed");
    expect(trigger.hasAttribute("data-placeholder")).toBe(true);
    expect(trigger.getAttribute("aria-labelledby")).toBe(`${trigger.id}-label`);
    expect(trigger.querySelector(".modexa-select-value > span")!.textContent).toBe("Pick one");
  });

  it("opens with Enter and Space, highlights with ArrowDown, picks with Enter", async () => {
    const onValueChange = vi.fn();
    render(SelectProbe, { onValueChange });
    const trigger = screen.getByRole("combobox");
    await fireEvent.keyDown(trigger, { key: "Enter" });
    await tick();
    const listbox = screen.getByRole("listbox");
    expect(trigger.getAttribute("data-state")).toBe("open");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(listbox.id);
    expect(listbox.getAttribute("data-state")).toBe("open");
    expect(highlighted()).toBe("Pick one");
    expect(document.querySelector(".modexa-select-item[data-current]")!.textContent).toBe("Pick one");
    expect(document.querySelector('[role="option"][data-disabled]')!.getAttribute("aria-disabled")).toBe("true");

    await fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(highlighted()).toBe("Alpha");
    await fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(highlighted()).toBe("Gamma"); // skips the disabled item
    await fireEvent.keyDown(document.activeElement!, { key: "Enter" });
    await tick();
    expect(onValueChange).toHaveBeenCalledWith("c");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(trigger.hasAttribute("data-placeholder")).toBe(false);
    expect(trigger.textContent).toContain("Gamma");
    expect(document.activeElement).toBe(trigger);

    await fireEvent.keyDown(trigger, { key: " " });
    await tick();
    expect(screen.getByRole("listbox")).toBeTruthy();
    expect(highlighted()).toBe("Gamma");
    expect(document.querySelector('[role="option"][data-state="checked"] .modexa-select-indicator > span[aria-hidden="true"]')).toBeTruthy();
  });

  it("Escape closes and returns focus to the trigger", async () => {
    render(SelectProbe, { initial: "a" });
    const trigger = screen.getByRole("combobox");
    await fireEvent.keyDown(trigger, { key: "Enter" });
    await tick();
    expect(document.activeElement?.textContent).toBe("Alpha");
    await fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await tick();
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(trigger.getAttribute("data-state")).toBe("closed");
    expect(document.activeElement).toBe(trigger);
  });

  it("portals the popup into the modal dialog", async () => {
    render(SelectInModalProbe);
    const trigger = screen.getByRole("combobox");
    await fireEvent.keyDown(trigger, { key: "Enter" });
    await tick();
    const listbox = screen.getByRole("listbox");
    expect(listbox.closest("dialog")).toBe(document.querySelector("dialog"));
    expect(listbox.parentElement!.hasAttribute("data-radix-popper-content-wrapper")).toBe(true);
  });
});
