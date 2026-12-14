// Amounts offered for a top-up and the rules for a valid one (P:pages/billing/BillingView.tsx).
import type { UiMessage } from "../../../shared/i18n/messages";

export const SINGLE = [10, 25, 50, 100];
export const BULK = [500, 1000, 5000, 10000];
export const TX_PAGE_SIZE = 20;
// The prototype preselects the second regular amount.
export const DEFAULT_AMOUNT = SINGLE[1];

const within = (a: number, min: number, max: number): boolean => a >= min && a <= max;

// Presets the account may buy: amounts outside min/max are left out, like TopUpPanel.
export function presetGroups(min: number, max: number): { single: number[]; bulk: number[] } {
  return { single: SINGLE.filter((a) => within(a, min, max)), bulk: BULK.filter((a) => within(a, min, max)) };
}

export function isValidTopup(amount: number, min: number, max: number): boolean {
  return Number.isFinite(amount) && within(amount, min, max);
}

export const pageCount = (total: number): number => Math.max(1, Math.ceil(total / TX_PAGE_SIZE));

// USD amounts in the active language, `digits` decimals at most (at least min(2, digits)).
export function usdFormatter(intlLocale: string): (v: number, digits?: number) => string {
  return (v, digits = 4) =>
    new Intl.NumberFormat(intlLocale, { style: "currency", currency: "USD", minimumFractionDigits: Math.min(2, digits), maximumFractionDigits: digits }).format(v);
}

export const kindLabel = (k: string): UiMessage => (k === "topup" ? "Top up" : k === "refund" ? "Refund" : "Adjustment");
export const methodLabel = (m: string): UiMessage => (m === "demo" ? "Demo" : m === "stripe" ? "Card" : "Manual");

// What the add-credit panel offers: demo top-ups or a contact note, the allowed range, bulk presets
// (companies), and disabled for a suspended company.
export interface TopupOptions { demo: boolean; min: number; max: number; bulk?: boolean; disabled?: boolean }
