import type { Fixtures } from './mockApi.ts'

// Deterministic catalog: 20 granted models (two pages of 12) mixing full, partial and missing prices,
// unknown context windows, long ids and cost/token limits over every period.
const FAMILIES = ['gpt-4o', 'claude-sonnet', 'gemini-pro', 'llama-3.1', 'mistral-large'] as const
const NAMES = ['GPT-4o', 'Claude Sonnet', 'Gemini Pro', 'Llama 3.1', 'Mistral Large'] as const
const PERIODS = ['5h', 'daily', 'weekly', 'monthly', 'permanent'] as const

function budgets(i: number) {
  if (i % 3 === 0) return []
  const one = (k: number) => ({
    id: `b_${i}_${k}`, scope_type: 'model', limit_type: (i + k) % 2 === 0 ? 'cost' : 'tokens',
    limit_value: (i + k) % 2 === 0 ? 5 + i * 2.5 : 250_000 * (i + 1), period: PERIODS[(i + k) % PERIODS.length], usage_current: 0, period_resets_at: null,
  })
  return i % 3 === 1 ? [one(0)] : [one(0), one(1)]
}

const models = Array.from({ length: 20 }, (_, i) => {
  const f = i % FAMILIES.length
  const v = Math.floor(i / FAMILIES.length)
  return {
    id: `m_${i}`,
    external_model_id: i === 7 ? 'provider-region/claude-sonnet-extended-thinking-2026-11-preview-long-identifier' : `${FAMILIES[f]}-v${v + 1}`,
    display_name: `${NAMES[f]} v${v + 1}`,
    context_window: i % 4 === 3 ? null : 32_000 * (f + 1) * (v + 1),
    input_price_per_1m_tokens: i % 5 === 4 ? null : 0.15 + f * 1.1 + v * 0.0375,
    output_price_per_1m_tokens: i % 5 === 4 || i % 7 === 2 ? null : 0.6 + f * 4.4 + v * 0.125,
    budgets: budgets(i),
  }
})

export const modelsData: Fixtures = { 'GET /api/v1/me/models': models }
