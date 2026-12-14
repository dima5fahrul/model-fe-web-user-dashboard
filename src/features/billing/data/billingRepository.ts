// API paths and calls of the billing pages; reads go through createApiResource (shared/application).
import { apiPost } from "../../../shared/data/apiClient";
import { openInvoice } from "../../../shared/data/invoice";
import type { Lang } from "../../../shared/i18n/i18n";

export const BILLING_PATH = "/api/v1/me/billing";
export const PROFILE_PATH = "/api/v1/me/profile";
export const orgBase = (orgId: string): string => `/api/v1/org/${orgId}`;

// Where one account's money lives: the personal wallet or a company wallet (P:CompanyBillingTab).
export interface BillingSource {
  topupPath: string;
  // One page of transactions (pages start at 1).
  txPath(page: number, size: number): string;
  invoicePath(txId: string): string;
}

export const personalSource: BillingSource = {
  topupPath: `${BILLING_PATH}/topup`,
  txPath: (page, size) => `${BILLING_PATH}/transactions?page=${page}&page_size=${size}`,
  invoicePath: (id) => `${BILLING_PATH}/transactions/${id}/invoice`,
};

export function companySource(base: string): BillingSource {
  return {
    topupPath: `${base}/billing/topup`,
    txPath: (page, size) => `${base}/billing/transactions?limit=${size}&offset=${(page - 1) * size}`,
    invoicePath: (id) => `${base}/billing/transactions/${id}/invoice`,
  };
}

export function postTopup(path: string, amount: number): Promise<{ balance_usd: number }> {
  return apiPost<{ balance_usd: number }>(path, { amount_usd: amount });
}

export function showInvoice(source: BillingSource, txId: string, lang: Lang, download: boolean): Promise<void> {
  return openInvoice(`${source.invoicePath(txId)}?lang=${lang}${download ? "&download=1" : ""}`, download);
}
