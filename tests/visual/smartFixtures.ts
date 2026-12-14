import type { Fixtures } from './mockApi.ts'
import { billingMe } from './billingFixtures.ts'
import { modelsData } from './modelsFixtures.ts'
import { usageFull } from './usageFixtures.ts'

// Smart Routing (/me/smart-routing): tiers and presets, smart keys in every state, and period stats.
// The clock is frozen at 2026-12-10T09:00:00Z.
const tiers = [
  { id: 'tier_light', name: 'Light', rank: 1, description: '', phrase_count: 12 },
  { id: 'tier_main', name: 'Main', rank: 2, description: '', phrase_count: 20 },
  { id: 'tier_top', name: 'Top', rank: 3, description: '', phrase_count: 8 },
]
const entry = (tier_id: string, model_id: string, external_model_id: string, display_name: string, granted = true) => ({ tier_id, model_id, external_model_id, display_name, granted })
const classes = [
  {
    id: 'cls_economy', name: 'Economy', description: 'Cheapest models first.', is_default: false,
    entries: [entry('tier_light', 'm_0', 'gpt-4o-v1', 'GPT-4o v1'), entry('tier_main', 'm_3', 'llama-3.1-v1', 'Llama 3.1 v1'), entry('tier_top', 'm_x', 'locked-model', 'Locked model', false)],
  },
  {
    id: 'cls_balanced', name: 'Balanced', description: 'A good default for most work.', is_default: true,
    entries: [entry('tier_light', 'm_0', 'gpt-4o-v1', 'GPT-4o v1'), entry('tier_main', 'm_1', 'claude-sonnet-v1', 'Claude Sonnet v1'), entry('tier_top', 'm_2', 'gemini-pro-v1', 'Gemini Pro v1')],
  },
]
export const smartData = { available: true, tiers, classes, default_class_id: 'cls_balanced' }

const base = {
  routing_mode: 'smart', smart_class_id: null, smart_class_name: null, smart_custom: false, last_used_at: null,
  expires_at: null, quota_usd: null, quota_spent_usd: 0, ip_allowlist: [], rpm_limit: null, tpm_limit: null, credit_threshold_pct: null, allowed_models: [],
}
const keys = [
  { ...base, id: 'key_support', name: 'Support bot', key_prefix: 'mdx_s7m8r9', status: 'active', created_at: '2026-11-28T10:00:00Z', smart_class_id: 'cls_balanced', smart_class_name: 'Balanced' },
  {
    ...base, id: 'key_custom', name: null, key_prefix: 'mdx_c0u1s2', status: 'active', created_at: '2026-12-01T12:30:00Z', smart_custom: true,
    expires_at: '2027-01-15T00:00:00Z', quota_usd: 50, quota_spent_usd: 12.5, credit_threshold_pct: 80, ip_allowlist: ['203.0.113.5', '10.0.0.0/8'],
  },
  { ...base, id: 'key_spent', name: 'Hackathon', key_prefix: 'mdx_q6u7o8', status: 'active', created_at: '2026-11-15T00:00:00Z', smart_class_id: 'cls_economy', smart_class_name: 'Economy', quota_usd: 5, quota_spent_usd: 5 },
  { ...base, id: 'key_expired', name: 'Old laptop', key_prefix: 'mdx_e3x4p5', status: 'active', created_at: '2026-09-01T00:00:00Z', smart_class_id: 'cls_balanced', smart_class_name: 'Balanced', expires_at: '2026-12-01T00:00:00Z' },
  // Revoked, but with savings in the period: still listed.
  { ...base, id: 'key_gone', name: 'Leaked key', key_prefix: 'mdx_r9v0k1', status: 'revoked', created_at: '2026-08-10T00:00:00Z', smart_class_id: 'cls_balanced', smart_class_name: 'Balanced' },
  // Revoked without requests, and a standard key: both hidden.
  { ...base, id: 'key_dead', name: 'Dead key', key_prefix: 'mdx_d1e2a3', status: 'revoked', created_at: '2026-08-10T00:00:00Z' },
  { ...base, id: 'key_std', name: 'VS Code', key_prefix: 'mdx_a1b2c3', status: 'active', created_at: '2026-11-02T03:15:00Z', routing_mode: 'standard' },
]

const keyStat = (key_id: string, requests: number, actual: number, baseline: number, by_tier: unknown[]) => ({
  key_id, key_name: key_id, key_prefix: 'mdx', requests, tokens_in: requests * 900, tokens_out: requests * 300,
  actual_cost_usd: actual, baseline_cost_usd: baseline, saved_usd: baseline - actual, by_tier,
})
export const smartStats = {
  available: true, from: '2026-11-11', to: '2026-12-10', service_fee_usd: 0, routed_requests: 1734,
  actual_cost_usd: 18.42, baseline_cost_usd: 41.9, net_saved_usd: 23.48,
  by_key: [
    keyStat('key_support', 1520, 15.3, 36.75, [
      { tier: 'Light', model_name: 'GPT-4o v1', requests: 1100, tokens: 1_320_000, cost_usd: 4.4 },
      { tier: 'Main', model_name: 'Claude Sonnet v1', requests: 360, tokens: 540_000, cost_usd: 7.2 },
      { tier: 'Top', model_name: 'Gemini Pro v1', requests: 60, tokens: 132_000, cost_usd: 3.7 },
    ]),
    keyStat('key_gone', 214, 3.12, 5.15, [{ tier: 'Light', model_name: 'GPT-4o v1', requests: 214, tokens: 256_800, cost_usd: 3.12 }]),
  ],
}

export const smartFull: Fixtures = {
  ...modelsData,
  'GET /api/v1/me/billing': billingMe,
  'GET /api/v1/me/keys': keys,
  'GET /api/v1/me/usage': usageFull,
  'GET /api/v1/me/smart-routing': smartData,
  'GET /api/v1/me/smart-routing/stats': smartStats,
}
export const smartStatsDown: Fixtures = { ...smartFull, 'GET /api/v1/me/smart-routing/stats': { ...smartStats, available: false, by_key: [] } }
export const smartCreated: Fixtures = { ...smartFull, 'POST /api/v1/me/keys': { key: 'mdx_n3w4k5_test-secret-not-real-0123456789abcdef' } }
export const smartDisabled: Fixtures = {
  ...smartFull,
  'GET /api/v1/me/config': { gateway_base_url: 'https://gateway.modexa.test', smart_routing_module: true, smart_routing: false },
}
