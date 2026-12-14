import { describe, expect, it } from "vitest";
import type { MeKey, MeModel, MeSmartClass, MeSmartTier } from "../../../shared/domain/me";
import { createSetupState } from "./setupState.svelte";

const tiers: MeSmartTier[] = [
  { id: "t1", name: "Light", rank: 1, description: "", phrase_count: 0 },
  { id: "t2", name: "Heavy", rank: 2, description: "", phrase_count: 0 },
];
const model = (id: string, name: string): MeModel => ({ id, display_name: name } as MeModel);
const chat = [model("m1", "Mini"), model("m2", "Big"), model("m3", "Other")];
const entry = (tier_id: string, model_id: string, display_name: string, granted = true) => ({ tier_id, model_id, external_model_id: model_id, display_name, granted });
const classes: MeSmartClass[] = [
  { id: "c_cheap", name: "Cheap", description: "", is_default: false, entries: [entry("t1", "m1", "Mini"), entry("t2", "m1", "Mini")] },
  { id: "c_bal", name: "Balanced", description: "", is_default: true, entries: [entry("t1", "m1", "Mini"), entry("t2", "mX", "Locked", false)] },
];
const key = (patch: Partial<MeKey>): MeKey => ({
  id: "k", name: "k", key_prefix: "mdx", status: "active", created_at: "", last_used_at: null,
  routing_mode: "smart", smart_class_id: null, smart_class_name: null, smart_custom: false, ...patch,
});

function withState(run: (s: ReturnType<typeof createSetupState>) => void) {
  const cleanup = $effect.root(() => run(createSetupState(() => classes, () => tiers, () => chat)));
  cleanup();
}

describe("createSetupState", () => {
  it("starts on the default preset", () => {
    withState((s) => {
      expect(s.setup).toBe("preset");
      expect(s.classId).toBe("c_bal");
      expect(s.valid).toBe(true);
      expect(s.payload()).toEqual({ class_id: "c_bal" });
    });
  });

  it("shows a preset's models, marking ones the user may not use", () => {
    withState((s) => {
      expect(s.modelFor("t1")).toEqual({ id: "m1", name: "Mini", unavailable: false });
      expect(s.modelFor("t2")).toEqual({ id: "", name: "Locked", unavailable: true });
      s.setClassPick("c_cheap");
      expect(s.payload()).toEqual({ class_id: "c_cheap" });
      s.setClassPick("gone");
      expect(s.classId).toBe("c_bal");
    });
  });

  it("switching to custom starts from the preset, keeping only usable models", () => {
    withState((s) => {
      s.setSetup("custom");
      expect(s.picks).toEqual({ t1: "m1", t2: "" });
      expect(s.valid).toBe(false);
      expect(s.modelFor("t2")).toEqual({ id: "", name: "", unavailable: false });
    });
  });

  it("changing one tier of a preset makes a custom setup from that preset", () => {
    withState((s) => {
      s.setClassPick("c_cheap");
      s.changeTier("t2", "m2");
      expect(s.setup).toBe("custom");
      expect(s.valid).toBe(true);
      expect(s.payload()).toEqual({ custom: { t1: "m1", t2: "m2" } });
      expect(s.modelFor("t2")).toEqual({ id: "m2", name: "Big", unavailable: false });
    });
  });

  it("resets from a key, or to the default for a new one", () => {
    withState((s) => {
      s.reset(key({ smart_class_id: "c_cheap" }));
      expect(s.setup).toBe("preset");
      expect(s.classId).toBe("c_cheap");
      s.reset(key({ smart_custom: true }));
      expect(s.setup).toBe("custom");
      expect(s.picks).toEqual({ t1: "m1", t2: "" });
      s.reset(null);
      expect(s.setup).toBe("preset");
      expect(s.classId).toBe("c_bal");
      expect(s.picks).toEqual({});
    });
  });
});
