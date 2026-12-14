import type { Fixtures } from './mockApi.ts'

// Deterministic billing data: 45 transactions (three pages of 20) mixing top-ups with invoices,
// refunds and adjustments, for the personal wallet (member) and the company wallet (owner).
const KINDS = ['topup', 'adjustment', 'topup', 'refund', 'topup'] as const
const METHODS = ['demo', 'manual', 'stripe'] as const
const TOTAL = 45

function txs(prefix: string, offset: number, count: number) {
  return Array.from({ length: count }, (_, j) => {
    const i = offset + j
    const kind = KINDS[i % KINDS.length]
    const amount = kind === 'adjustment' ? -((i % 7) + 1.25) : kind === 'refund' ? 3.5 + (i % 3) : [10, 25, 50, 100, 500][i % 5]
    return {
      id: `${prefix}_tx_${i}`,
      kind,
      amount_usd: amount,
      balance_after_usd: Math.round((980.1234 - i * 17.31) * 10000) / 10000,
      method: METHODS[i % METHODS.length],
      reference: i % 4 === 0 ? `REF-${1000 + i}` : '',
      note: i % 4 === 1 ? 'Koreksi saldo' : '',
      created_at: new Date(Date.UTC(2026, 11, 9, 15, 30) - i * 7 * 3600_000).toISOString(),
      ...(kind === 'topup' ? { invoice_no: `INV-2026-${String(500 - i).padStart(4, '0')}` } : {}),
    }
  })
}
const page = (prefix: string, n: number) => ({ total: TOTAL, page: n, page_size: 20, items: txs(prefix, (n - 1) * 20, Math.min(20, TOTAL - (n - 1) * 20)) })

export const billingMe = { balance_usd: 42.5678, demo_mode: true, topup_presets: [10, 25, 50, 100], min_topup_usd: 10, max_topup_usd: 1000, total_topup_usd: 1250, total_spent_usd: 1207.4322, low_balance: false }

export const memberBilling: Fixtures = {
  'GET /api/v1/me/billing': billingMe,
  'GET /api/v1/me/billing/transactions': page('me', 1),
  'GET /api/v1/me/billing/transactions?page=2&page_size=20': page('me', 2),
  'POST /api/v1/me/billing/topup': { balance_usd: 142.5678 },
}

export const lowBilling: Fixtures = { ...memberBilling, 'GET /api/v1/me/billing': { ...billingMe, balance_usd: 2.15, low_balance: true } }

export const ownerBilling: Fixtures = {
  'GET /api/v1/org/org_acme': {
    organization: { id: 'org_acme', name: 'Acme Corp', address: 'Jl. Sudirman 1, Jakarta', pic_name: 'Oscar Owner', pic_phone: '+62 811 000 111', balance_usd: 3120.75, status: 'active', created_at: '2026-01-15T03:00:00Z', active_keys: 12, spent_usd: 8879.25, owner_email: 'owner@acme.test' },
    demo_topup: true, min_topup_usd: 25, max_topup_usd: 5000,
  },
  'GET /api/v1/org/org_acme/billing/transactions': { items: page('org', 1).items, total: TOTAL },
}
