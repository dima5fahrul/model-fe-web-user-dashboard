// Reads of the dashboard: the profile, the wallet totals and the active key count.
import { createApiResource, type ApiResource } from "../../../shared/application/resource.svelte";
import type { MeBilling, MeKey, MeProfile } from "../../../shared/domain/me";
import type { OrgOverview } from "../../../shared/domain/org";
import { BILLING_PATH, KEYS_PATH, orgPath, PROFILE_PATH } from "../data/dashboardRepository";

export const createProfile = (): ApiResource<MeProfile> => createApiResource<MeProfile>(() => PROFILE_PATH);
export const createBilling = (): ApiResource<MeBilling> => createApiResource<MeBilling>(() => BILLING_PATH);
// Company owners count the company's keys, everyone else their own (P:AccountSummary).
export const createOrg = (orgId: () => string | null): ApiResource<OrgOverview> => createApiResource<OrgOverview>(() => {
  const id = orgId();
  return id === null ? null : orgPath(id);
});
export const createKeys = (enabled: () => boolean): ApiResource<MeKey[]> => createApiResource<MeKey[]>(() => (enabled() ? KEYS_PATH : null));
