import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import MultiProbe from "./test/MultiProbe.svelte";

beforeEach(() => vi.useFakeTimers());
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe("SearchMultiSelect", () => {
  it("filters by label and hint after typing", async () => {
    render(MultiProbe, { onChange: () => {} });
    await fireEvent.click(screen.getByRole("button", { name: "Models" }));
    expect(screen.getAllByRole("option")).toHaveLength(3);
    await fireEvent.input(screen.getByRole("searchbox"), { target: { value: "anthro" } });
    await vi.advanceTimersByTimeAsync(200);
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Claude anthropic"]);
    await fireEvent.input(screen.getByRole("searchbox"), { target: { value: "zzz" } });
    await vi.advanceTimersByTimeAsync(200);
    expect(document.querySelector(".msel-empty")).toBeTruthy();
  });

  it("picking two options calls onChange with both and shows chips", async () => {
    const onChange = vi.fn();
    render(MultiProbe, { onChange });
    const trigger = screen.getByRole("button", { name: "Models" });
    expect(trigger.textContent).toContain("Choose");
    await fireEvent.click(trigger);
    const boxes = screen.getAllByRole("checkbox");
    await fireEvent.click(boxes[0]);
    await fireEvent.click(boxes[1]);
    expect(onChange).toHaveBeenLastCalledWith(["gpt", "claude"]);
    expect([...document.querySelectorAll(".msel-chip")].map((c) => c.textContent)).toEqual(["GPT", "Claude"]);
    expect(screen.getByRole("listbox").getAttribute("aria-multiselectable")).toBe("true");
  });

  it("single mode picks one and closes", async () => {
    const onChange = vi.fn();
    render(MultiProbe, { onChange, single: true });
    await fireEvent.click(screen.getByRole("button", { name: "Models" }));
    await fireEvent.click(screen.getByText("Gemini"));
    expect(onChange).toHaveBeenCalledWith(["gemini"]);
    expect(screen.queryByRole("listbox")).toBeNull();
  });
});
