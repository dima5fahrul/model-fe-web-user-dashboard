// Reads and actions of the company page.
import { createApiResource, type ApiResource } from "../../../shared/application/resource.svelte";
import { ApiError } from "../../../shared/data/apiClient";
import type { OrgKey, OrgOverview, OrgUnit } from "../../../shared/domain/org";
import { locale } from "../../../shared/i18n/locale.svelte";
import { limitsPayload, type LimitsDraft } from "../../keys";
import {
  deleteOrgKey, deleteUnit, keysPath, patchOrgKeyLimits, patchUnit, postOrgKey, postUnit, unitsPath,
} from "../data/companyRepository";

export { orgBase, modelsPath } from "../data/companyRepository";

export { createProfile } from "../../../shared/application/profile.svelte";
export const createOverview = (base: () => string | null): ApiResource<OrgOverview> => createApiResource<OrgOverview>(base);
export const createUnits = (base: () => string): ApiResource<OrgUnit[]> => createApiResource<OrgUnit[]>(() => unitsPath(base()));
export const createOrgKeys = (base: () => string): ApiResource<OrgKey[]> => createApiResource<OrgKey[]>(() => keysPath(base()));

// The tabs of the page; anything else in ?tab= opens the structure.
export const TABS = ["structure", "keys", "overview"] as const;
export type Tab = (typeof TABS)[number];
export const tabFrom = (raw: string | null): Tab => TABS.find((t) => t === raw) ?? "structure";
// Query string of a tab (P:setParams(t === "structure" ? {} : { tab: t })): any other parameter is dropped.
export const tabSearch = (t: Tab): { tab?: Tab } => (t === "structure" ? {} : { tab: t });

export type Outcome<T> = { ok: true; value: T } | { ok: false; error: string };

async function attempt<T>(run: () => Promise<T>): Promise<Outcome<T>> {
  try {
    return { ok: true, value: await run() };
  } catch (err) {
    return { ok: false, error: err instanceof ApiError ? locale.feedback(err.code) : locale.ui("Could not save changes. Try again.") };
  }
}

export const addUnit = (base: string, name: string, parent: OrgUnit | null): Promise<Outcome<unknown>> =>
  attempt(() => postUnit(base, name.trim(), parent?.id));
export const renameUnit = (base: string, unit: OrgUnit, name: string): Promise<Outcome<unknown>> =>
  attempt(() => patchUnit(base, unit.id, name.trim()));
export const removeUnit = (base: string, id: string): Promise<Outcome<unknown>> => attempt(() => deleteUnit(base, id));

// The new key's secret, to be shown once.
export const createOrgKey = (base: string, name: string, unitId: string | undefined, limits: LimitsDraft): Promise<Outcome<string>> =>
  attempt(async () => (await postOrgKey(base, { name: name.trim() || undefined, unit_id: unitId, ...limitsPayload(limits) })).key);
export const saveOrgKeyLimits = (base: string, id: string, limits: LimitsDraft): Promise<Outcome<unknown>> =>
  attempt(() => patchOrgKeyLimits(base, id, limitsPayload(limits)));
export const endOrgKey = (base: string, id: string, remove: boolean): Promise<Outcome<unknown>> => attempt(() => deleteOrgKey(base, id, remove));
