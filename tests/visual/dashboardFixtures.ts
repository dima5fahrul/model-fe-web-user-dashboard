import type { Fixtures } from './mockApi.ts'
import { billingMe, ownerBilling } from './billingFixtures.ts'
import { usageEmpty, usageFull } from './usageFixtures.ts'

// Dashboard (/me): wallet totals, usage for the range and the active key count.
const key = (i: number, status: string) => ({
  id: `key_${i}`, name: `Key ${i}`, key_prefix: `mdx_${i}`, status, created_at: '2026-11-01T03:00:00Z', last_used_at: null,
  routing_mode: 'standard', smart_class_id: null, smart_class_name: null, smart_custom: false,
})
const keys = [key(1, 'active'), key(2, 'active'), key(3, 'revoked'), key(4, 'active')]

export const dashboardMember: Fixtures = { 'GET /api/v1/me/billing': billingMe, 'GET /api/v1/me/keys': keys, 'GET /api/v1/me/usage': usageFull }
export const dashboardOwner: Fixtures = { 'GET /api/v1/me/billing': billingMe, 'GET /api/v1/org/org_acme': ownerBilling['GET /api/v1/org/org_acme'], 'GET /api/v1/me/usage': usageFull }
export const dashboardEmptyBalance: Fixtures = { ...dashboardMember, 'GET /api/v1/me/billing': { ...billingMe, balance_usd: 0, low_balance: true } }
export const dashboardNoUsage: Fixtures = { ...dashboardMember, 'GET /api/v1/me/usage': usageEmpty }
