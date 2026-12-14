// Reads and actions of the billing pages.
import { createApiResource, type ApiResource } from "../../../shared/application/resource.svelte";
import { ApiError } from "../../../shared/data/apiClient";
import type { MeBalanceTx, MeBilling, MeProfile } from "../../../shared/domain/me";
import type { OrgOverview } from "../../../shared/domain/org";
import { locale } from "../../../shared/i18n/locale.svelte";
import type { UiMessage } from "../../../shared/i18n/messages";
import { BILLING_PATH, PROFILE_PATH, postTopup, showInvoice, type BillingSource } from "../data/billingRepository";

export { companySource, orgBase, personalSource, type BillingSource } from "../data/billingRepository";

export const createBilling = (): ApiResource<MeBilling> => createApiResource<MeBilling>(() => BILLING_PATH);
export const createProfile = (): ApiResource<MeProfile> => createApiResource<MeProfile>(() => PROFILE_PATH);
export const createOrgOverview = (base: () => string): ApiResource<OrgOverview> => createApiResource<OrgOverview>(base);
export const createTransactions = (path: () => string): ApiResource<{ items: MeBalanceTx[]; total: number }> => createApiResource(path);

// True while the prepaid balance is known to be empty: new API keys need credit first (P:BalanceBits).
export function createBalanceEmpty(): { readonly value: boolean } {
  const billing = createBilling();
  return { get value() { return !!billing.data && billing.data.balance_usd <= 0; } };
}

export type Outcome<T> = { ok: true; value: T } | { ok: false; error: string };

async function attempt<T>(run: () => Promise<T>, fallback: UiMessage): Promise<Outcome<T>> {
  try {
    return { ok: true, value: await run() };
  } catch (err) {
    return { ok: false, error: err instanceof ApiError ? locale.feedback(err.code) : locale.ui(fallback) };
  }
}

// The new balance, or the error text to show.
export function topUp(source: BillingSource, amount: number): Promise<Outcome<number>> {
  return attempt(async () => (await postTopup(source.topupPath, amount)).balance_usd, "Could not save changes. Try again.");
}

export function openTxInvoice(source: BillingSource, txId: string, download: boolean): Promise<Outcome<void>> {
  return attempt(() => showInvoice(source, txId, locale.lang, download), "The invoice could not be opened. Try again.");
}
