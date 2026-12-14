// Public surface of the billing feature (the dashboard, keys, playground and smart routing pages
// show the empty-balance banner; the company page reuses the wallet tab).
// BillingPage is not exported: src/app/routes.ts imports it lazily.
export { default as BillingView } from "./ui/BillingView.svelte";
export { default as CompanyBillingTab } from "./ui/CompanyBillingTab.svelte";
export { default as EmptyBalanceBanner } from "./ui/EmptyBalanceBanner.svelte";
export { createBalanceEmpty, companySource, personalSource, type BillingSource } from "./application/billing.svelte";
export type { TopupOptions } from "./domain/topup";
