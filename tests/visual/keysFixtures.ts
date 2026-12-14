import type { Fixtures } from './mockApi.ts'
import { billingMe } from './billingFixtures.ts'
import { modelsData } from './modelsFixtures.ts'

// API keys (/me/keys): every state and limit the list shows. The clock is frozen at 2026-12-10T09:00:00Z.
const base = {
  routing_mode: 'standard', smart_class_id: null, smart_class_name: null, smart_custom: false,
  expires_at: null, quota_usd: null, quota_spent_usd: 0, ip_allowlist: [], rpm_limit: null, tpm_limit: null, credit_threshold_pct: null, allowed_models: [],
}
const keys = [
  { ...base, id: 'key_vscode', name: 'VS Code', key_prefix: 'mdx_a1b2c3', status: 'active', created_at: '2026-11-02T03:15:00Z', last_used_at: '2026-12-09T14:20:00Z' },
  {
    ...base, id: 'key_ci', name: 'CI pipeline', key_prefix: 'mdx_d4e5f6', status: 'active', created_at: '2026-10-20T08:00:00Z', last_used_at: '2026-12-10T07:45:00Z',
    expires_at: '2027-01-15T00:00:00Z', quota_usd: 50, quota_spent_usd: 42.125, credit_threshold_pct: 80, rpm_limit: 1200, tpm_limit: 2500000,
    allowed_models: ['gpt-4o-v1', 'claude-sonnet-v1'], ip_allowlist: ['203.0.113.5', '10.0.0.0/8'],
  },
  {
    ...base, id: 'key_smart', name: 'Support bot', key_prefix: 'mdx_s7m8r9', status: 'active', created_at: '2026-11-28T10:00:00Z', last_used_at: null,
    routing_mode: 'smart', smart_class_id: 'cls_balanced', smart_class_name: 'Balanced',
  },
  { ...base, id: 'key_custom', name: null, key_prefix: 'mdx_c0u1s2', status: 'active', created_at: '2026-12-01T12:30:00Z', last_used_at: '2026-12-08T09:00:00Z', routing_mode: 'smart', smart_custom: true },
  { ...base, id: 'key_old', name: 'Old laptop', key_prefix: 'mdx_e3x4p5', status: 'active', created_at: '2026-09-01T00:00:00Z', last_used_at: '2026-11-30T23:59:00Z', expires_at: '2026-12-01T00:00:00Z' },
  { ...base, id: 'key_spent', name: 'Hackathon', key_prefix: 'mdx_q6u7o8', status: 'active', created_at: '2026-11-15T00:00:00Z', last_used_at: '2026-11-16T18:00:00Z', quota_usd: 5, quota_spent_usd: 5 },
  { ...base, id: 'key_revoked', name: 'Leaked key', key_prefix: 'mdx_r9v0k1', status: 'revoked', created_at: '2026-08-10T00:00:00Z', last_used_at: '2026-08-12T00:00:00Z' },
]

export const keysData: Fixtures = { 'GET /api/v1/me/billing': billingMe, 'GET /api/v1/me/keys': keys, ...modelsData }
export const keysEmptyBalance: Fixtures = { ...keysData, 'GET /api/v1/me/billing': { ...billingMe, balance_usd: 0, low_balance: true } }
// The secret is a fake test value; the page shows it once in the "Your new key" dialog.
export const keysCreated: Fixtures = { ...keysData, 'POST /api/v1/me/keys': { key: 'mdx_n3w4k5_test-secret-not-real-0123456789abcdef' } }
