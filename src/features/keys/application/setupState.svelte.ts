// Model setup of a smart key: a preset (class) or one model per tier (P:useSetupState).
import type { MeKey, MeModel, MeSmartClass, MeSmartTier } from "../../../shared/domain/me";

export interface SetupState {
  readonly setup: "preset" | "custom";
  setSetup(next: "preset" | "custom"): void;
  readonly classId: string;
  setClassPick(id: string): void;
  readonly picks: Record<string, string>;
  reset(k?: MeKey | null): void;
  changeTier(tierId: string, modelId: string): void;
  readonly valid: boolean;
  payload(): { class_id: string } | { custom: Record<string, string> };
  modelFor(tierId: string): { id: string; name: string; unavailable: boolean };
  readonly selected: MeSmartClass | undefined;
}

export function createSetupState(classes: () => MeSmartClass[], tiers: () => MeSmartTier[], chatModels: () => MeModel[]): SetupState {
  let setup = $state<"preset" | "custom">("preset");
  let classPick = $state("");
  let picks = $state.raw<Record<string, string>>({});
  const defaultClass = $derived(classes().find((c) => c.is_default) ?? classes()[0]);
  const classId = $derived(classes().some((c) => c.id === classPick) ? classPick : defaultClass?.id ?? "");
  const selected = $derived(classes().find((c) => c.id === classId));

  // A personal map starts from a class, keeping only the models this user may use.
  const picksFrom = (c?: MeSmartClass) => {
    const next: Record<string, string> = {};
    for (const t of tiers()) {
      const e = c?.entries.find((x) => x.tier_id === t.id);
      next[t.id] = e && chatModels().some((m) => m.id === e.model_id) ? e.model_id : "";
    }
    return next;
  };

  return {
    get setup() { return setup; },
    setSetup(next) {
      if (next === "custom" && !Object.values(picks).some(Boolean)) picks = picksFrom(selected);
      setup = next;
    },
    get classId() { return classId; },
    setClassPick(id) { classPick = id; },
    get picks() { return picks; },
    reset(k) {
      setup = k?.smart_custom ? "custom" : "preset";
      classPick = k?.smart_class_id ?? "";
      picks = k?.smart_custom ? picksFrom(defaultClass) : {};
    },
    // Changing one tier of a preset turns it into a personal setup that starts from that preset.
    changeTier(tierId, modelId) {
      picks = { ...(setup === "preset" ? picksFrom(selected) : picks), [tierId]: modelId };
      setup = "custom";
    },
    get valid() { return setup === "preset" ? classId !== "" : tiers().length > 0 && tiers().every((t) => picks[t.id]); },
    payload: () => (setup === "preset" ? { class_id: classId } : { custom: picks }),
    modelFor(tierId) {
      if (setup === "custom") {
        const m = chatModels().find((x) => x.id === picks[tierId]);
        return { id: m?.id ?? "", name: m?.display_name ?? "", unavailable: false };
      }
      const e = selected?.entries.find((x) => x.tier_id === tierId);
      return { id: e && chatModels().some((m) => m.id === e.model_id) ? e.model_id : "", name: e?.display_name ?? "", unavailable: !!e && !e.granted };
    },
    get selected() { return selected; },
  };
}
