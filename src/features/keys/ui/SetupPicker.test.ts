import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import type { MeModel, MeSmartClass, MeSmartTier } from "../../../shared/domain/me";
import type { SetupState } from "../application/setupState.svelte";
import SetupProbe from "./test/SetupProbe.svelte";

afterEach(() => cleanup());

const tiers: MeSmartTier[] = [
  { id: "t1", name: "Tier A", rank: 1, description: "", phrase_count: 0 },
  { id: "t2", name: "Tier B", rank: 2, description: "", phrase_count: 0 },
];
const chatModels = [{ id: "m1", display_name: "Mini" }, { id: "m2", display_name: "Big" }] as MeModel[];
const entry = (tier_id: string, model_id: string, display_name: string, granted = true) => ({ tier_id, model_id, external_model_id: model_id, display_name, granted });
const classes: MeSmartClass[] = [
  { id: "c_bal", name: "Balanced", description: "Good for most work", is_default: true, entries: [entry("t1", "m1", "Mini"), entry("t2", "mX", "Locked", false)] },
];

function setup(hint = false) {
  let s!: SetupState;
  const view = render(SetupProbe, { classes, tiers, chatModels, hint, onState: (x: SetupState) => (s = x) });
  return { s, ...view };
}
const rows = () => [...document.querySelectorAll(".smart-tier-row")];

describe("SetupPicker and TierRows", () => {
  it("shows the preset, its description and each tier's model, marking one the user may not use", () => {
    setup(true);
    expect(screen.getByRole("combobox").textContent).toContain("Balanced");
    expect(document.querySelector(".smart-setup > .smart-help")!.textContent).toBe("Good for most work");
    expect(rows().map((r) => r.querySelector(".smart-tier")!.textContent)).toEqual(["Tier A", "Tier B"]);
    expect(rows()[0].querySelector(".smart-model")!.textContent).toBe("Mini");
    expect(rows()[1].querySelector(".smart-off")).not.toBeNull();
    expect(document.querySelectorAll(".smart-setup > .smart-help")).toHaveLength(2); // the hint
  });

  it("switching to custom shows a model picker for each empty tier, with no Change button", async () => {
    const { s } = setup();
    await fireEvent.click(screen.getAllByRole("radio")[1]);
    await tick();
    expect(s.setup).toBe("custom");
    expect(screen.queryByText("Balanced")).toBeNull(); // the preset picker is gone
    expect(rows()[0].querySelector(".smart-model")!.textContent).toBe("Mini");
    expect(rows()[0].querySelector(".smart-change")).not.toBeNull();
    expect(rows()[1].querySelector('[role="combobox"]')).not.toBeNull();
    expect(rows()[1].querySelector(".smart-change")).toBeNull();
  });

  it("Change opens the tier's picker and turns into Done", async () => {
    setup();
    const before = rows()[0].querySelector(".smart-change")!.textContent;
    await fireEvent.click(rows()[0].querySelector(".smart-change")!);
    await tick();
    expect(rows()[0].querySelector('[role="combobox"]')).not.toBeNull();
    expect(rows()[0].querySelector(".smart-change")!.textContent).not.toBe(before);
    await fireEvent.click(rows()[0].querySelector(".smart-change")!);
    await tick();
    expect(rows()[0].querySelector('[role="combobox"]')).toBeNull();
  });

  it("picking a model for a tier of a preset makes the setup custom", async () => {
    const { s } = setup();
    await fireEvent.click(rows()[1].querySelector(".smart-change")!);
    await tick();
    await fireEvent.keyDown(rows()[1].querySelector('[role="combobox"]')!, { key: "Enter" });
    await tick();
    await fireEvent.click(screen.getByRole("option", { name: "Big" }));
    await tick();
    expect(s.setup).toBe("custom");
    expect(s.payload()).toEqual({ custom: { t1: "m1", t2: "m2" } });
    expect(rows()[1].querySelector(".smart-model")!.textContent).toBe("Big");
  });
});
