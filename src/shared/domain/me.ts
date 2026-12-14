// Types mirror the gateway's /api/v1/me/* responses (docs/FSD.md v1.29).
export interface MeProfile { id: string; email: string; name: string; customer_id: string | null; customer_name: string | null; is_platform_admin: boolean; organization?: MeOrganization | null }
export interface MeOrganization { id: string; name: string; status: "active" | "suspended" }
// Fired after the profile is saved so the shell reloads what it shows.
export const PROFILE_CHANGED = "modexa:profile-changed";
// An account that owns a company has one wallet (the company's) and sets up its keys there.
export const ownedCompany = (profile: MeProfile | null | undefined) => profile?.organization ?? undefined;
export interface MeBudget {
  id: string; scope_type: string; limit_type: "cost" | "tokens"; limit_value: number;
  period: "5h" | "daily" | "weekly" | "monthly" | "permanent"; usage_current: number; period_resets_at: string | null;
}
export interface MeModel {
  id: string; external_model_id: string; display_name: string; context_window: number | null;
  input_price_per_1m_tokens: number | null; output_price_per_1m_tokens: number | null; budgets: MeBudget[];
}
export interface MeKey {
  id: string; name: string | null; key_prefix: string; status: string; created_at: string; last_used_at: string | null;
  routing_mode: "standard" | "smart"; smart_class_id: string | null; smart_class_name: string | null; smart_custom: boolean;
  // Limits (older gateways omit them: treat missing as no limit).
  expires_at?: string | null; quota_usd?: number | null; quota_spent_usd?: number; ip_allowlist?: string[];
  // Optional limits: null or empty means no limit.
  rpm_limit?: number | null; tpm_limit?: number | null; credit_threshold_pct?: number | null; allowed_models?: string[];
}
export interface MeSmartTierStat { tier: string; requests: number; tokens: number; cost_usd: number; model_name: string }
export interface MeSmartKeyStat {
  key_id: string; key_name: string; key_prefix: string; requests: number; tokens_in: number; tokens_out: number;
  actual_cost_usd: number; baseline_cost_usd: number; saved_usd: number; by_tier: MeSmartTierStat[];
}
export interface MeSmartStats {
  available: boolean; from: string; to: string; service_fee_usd: number; routed_requests: number;
  actual_cost_usd: number; baseline_cost_usd: number; net_saved_usd: number; by_key: MeSmartKeyStat[];
}
export interface MeUsage {
  available: boolean; from: string; to: string;
  totals: { requests: number; errors: number; tokens_in: number; tokens_out: number; tokens_cache_read: number; cost_usd: number; avg_rpm: number; avg_tpm: number };
  daily: { date: string; requests: number; errors: number; tokens: number; cost_usd: number }[];
  by_model: { model_id: string; display_name: string; requests: number; tokens_in: number; tokens_out: number; cost_usd: number }[];
  by_tier: { tier: string; requests: number; tokens: number; cost_usd: number }[];
  // Newer gateways only; missing means the stacked chart is replaced by a neutral note.
  daily_by_model?: { date: string; model_id: string; display_name: string; requests: number; tokens_in: number; tokens_out: number; cost_usd: number }[];
  data_range: { first: string; last: string } | null;
}
export interface MeProviderRow {
  provider_id: string; name: string; requests: number; success_rate: number; errors: number;
  avg_latency_ms: number | null; p95_latency_ms: number | null; avg_throughput_tps: number | null;
  tokens_in: number; tokens_out: number; cost_usd: number; models: string[];
}
export interface MeUsageProviders {
  available: boolean; from: string; to: string; primary_provider: string | null; provider_count: number; avg_success_rate: number | null;
  fastest_provider: { name: string; avg_latency_ms: number } | null; providers: MeProviderRow[];
}
export interface MePerfModel { model_id: string; display_name: string }
export interface MeUsagePerformance {
  available: boolean; from: string; to: string; avg_latency_ms: number | null; avg_ttft_ms: number | null; avg_throughput_tps: number | null;
  fastest: (MePerfModel & { avg_latency_ms: number }) | null; slowest: (MePerfModel & { avg_latency_ms: number }) | null;
  highest_throughput: (MePerfModel & { tps: number }) | null; lowest_throughput: (MePerfModel & { tps: number }) | null;
  by_model: { model_id: string; display_name: string; requests: number; avg_latency_ms: number | null; p50_latency_ms: number | null; p95_latency_ms: number | null; avg_ttft_ms: number | null; avg_throughput_tps: number | null }[];
  daily: { date: string; avg_latency_ms: number | null; p95_latency_ms: number | null; avg_throughput_tps: number | null; requests: number }[];
}
export interface MeLogItem {
  id: string; created_at: string; key_id: string | null; key_name: string | null; key_prefix: string | null;
  model_id: string; model_name: string; requested_model: string; tier: string | null; routing_mode: string;
  prompt_preview: string; tokens_in: number; tokens_out: number; tokens_cache_read: number; cost_usd: number;
  stream: boolean; protocol: string; latency_ms: number; ttft_ms: number | null; throughput_tps: number | null;
  finish_reason: string | null; status: string; error_code: string | null;
}
export interface MeLogs {
  available: boolean; total: number; page: number; page_size: number; items: MeLogItem[];
  filter_options: { models: { id: string; name: string }[]; tiers: string[]; keys: { id: string; name: string; prefix: string }[] };
}
export interface MeLogDetail extends MeLogItem { prompt: string; response: string }
export interface MeSummary {
  models: { model_id: string; display_name: string; spent_usd: number; limit_usd: number | null; requests_30d: number }[];
  keys_count: number;
}
// smart_routing_module: the gateway has the Smart Routing module on (the CMS shows its menu).
// smart_routing: the admin also switched it on, so users can create smart keys and use model "auto".
export interface MeConfig { gateway_base_url: string; smart_routing_module: boolean; smart_routing: boolean }
export interface MeSmartTier { id: string; name: string; rank: number; description: string; phrase_count: number }
export interface MeSmartEntry { tier_id: string; model_id: string; external_model_id: string; display_name: string; granted: boolean }
export interface MeSmartClass { id: string; name: string; description: string; is_default: boolean; entries: MeSmartEntry[] }
export interface MeSmart { available: boolean; tiers: MeSmartTier[]; classes: MeSmartClass[]; default_class_id: string | null }
// "$5.00" or "2.5M tokens"; the period is shown separately.
export function formatLimit(b: MeBudget, locale: string): string {
  return b.limit_type === "cost"
    ? new Intl.NumberFormat(locale, { style: "currency", currency: "USD" }).format(b.limit_value)
    : `${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(b.limit_value / 1_000_000)}M`;
}
export const PERIOD_LABEL = { "5h": "5 hours", daily: "Daily", weekly: "Weekly", monthly: "Monthly", permanent: "Permanent" } as const;

// Prepaid balance (GET /api/v1/me/billing and /billing/transactions, POST /billing/topup).
export interface MeBilling {
  balance_usd: number; demo_mode: boolean; topup_presets: number[]; min_topup_usd: number; max_topup_usd: number;
  total_topup_usd: number; total_spent_usd: number; low_balance: boolean;
}
export interface MeBalanceTx {
  id: string; kind: "topup" | "adjustment" | "refund"; amount_usd: number; balance_after_usd: number;
  method: "demo" | "stripe" | "manual"; reference: string; note: string; created_at: string;
  invoice_no?: string; // top-ups only
}
export interface MeBalanceTxPage { total: number; page: number; page_size: number; items: MeBalanceTx[] }
