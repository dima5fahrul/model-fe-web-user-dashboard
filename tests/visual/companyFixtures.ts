import type { Fixtures } from './mockApi.ts'
import { ownerBilling } from './billingFixtures.ts'
import { modelsData } from './modelsFixtures.ts'

// Company Management (/me/company): a structure three levels deep and company keys in several units
// and states. The clock is frozen at 2026-12-10T09:00:00Z.
const units = [
  { id: 'u_tech', parent_id: null, kind: 'business_unit', name: 'Teknologi Informasi', active_keys: 3 },
  { id: 'u_ops', parent_id: null, kind: 'business_unit', name: 'Operasional', active_keys: 1 },
  { id: 'u_data', parent_id: 'u_tech', kind: 'division', name: 'Divisi Riset Data', active_keys: 2 },
  { id: 'u_app', parent_id: 'u_tech', kind: 'division', name: 'Aplikasi Mobile', active_keys: 1 },
  { id: 'u_ml', parent_id: 'u_data', kind: 'department', name: 'Machine Learning', active_keys: 1 },
]
const base = {
  routing_mode: 'standard', smart_class_id: null, smart_class_name: null, smart_custom: false, last_used_at: null,
  expires_at: null, quota_usd: null, quota_spent_usd: 0, ip_allowlist: [], rpm_limit: null, tpm_limit: null, credit_threshold_pct: null, allowed_models: [],
}
const keys = [
  {
    ...base, id: 'ok_ml', name: 'Training pipeline', key_prefix: 'mdx_o1m2l3', status: 'active', created_at: '2026-10-01T00:00:00Z', org_unit_id: 'u_ml',
    expires_at: '2027-02-01T00:00:00Z', quota_usd: 200, quota_spent_usd: 170.5, credit_threshold_pct: 80, rpm_limit: 600, tpm_limit: 1000000,
    allowed_models: ['gpt-4o-v1'], ip_allowlist: ['198.51.100.7', '10.10.0.0/16'],
  },
  { ...base, id: 'ok_app', name: 'Mobile backend', key_prefix: 'mdx_o4a5p6', status: 'active', created_at: '2026-11-01T00:00:00Z', org_unit_id: 'u_app' },
  { ...base, id: 'ok_none', name: null, key_prefix: 'mdx_o7n8o9', status: 'active', created_at: '2026-11-20T00:00:00Z', expires_at: '2026-12-01T00:00:00Z' },
  { ...base, id: 'ok_old', name: 'Old ops script', key_prefix: 'mdx_o0l1d2', status: 'revoked', created_at: '2026-06-01T00:00:00Z', org_unit_id: 'u_ops' },
]

export const companyData: Fixtures = {
  ...ownerBilling,
  'GET /api/v1/org/org_acme/units': units,
  'GET /api/v1/org/org_acme/keys': keys,
  'GET /api/v1/org/org_acme/models': modelsData['GET /api/v1/me/models'],
}
