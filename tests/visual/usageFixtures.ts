import type { Fixtures } from './mockApi.ts'

// Deterministic usage data for the usage cases: 20 days (2026-11-20..2026-12-09), nine models
// (so the donuts fold one into "Other"), three smart tiers and the per-model daily breakdown.
const MODELS = [
  ['mdl_gpt4o', 'GPT-4o'], ['mdl_claude', 'Claude Sonnet 4'], ['mdl_gemini', 'Gemini 2.5 Pro'], ['mdl_llama', 'Llama 3.3 70B'],
  ['mdl_mistral', 'Mistral Large'], ['mdl_qwen', 'Qwen 2.5 72B'], ['mdl_deepseek', 'DeepSeek V3'], ['mdl_haiku', 'Claude Haiku'], ['mdl_mini', 'GPT-4o mini'],
] as const
const DAYS = Array.from({ length: 20 }, (_, i) => new Date(Date.UTC(2026, 10, 20 + i)).toISOString().slice(0, 10))

const dailyByModel = DAYS.flatMap((date, d) => MODELS.map(([model_id, display_name], m) => {
  const requests = ((d * 7 + m * 13) % 23) * (9 - m) + 5
  const tokens_in = requests * (180 + m * 40)
  const tokens_out = requests * (90 + m * 25)
  return { date, model_id, display_name, requests, tokens_in, tokens_out, cost_usd: Math.round(requests * (0.004 + m * 0.0015) * 10000) / 10000 }
}))
const sum = <T>(rows: T[], pick: (r: T) => number) => rows.reduce((a, r) => a + pick(r), 0)
const round4 = (v: number) => Math.round(v * 10000) / 10000

const daily = DAYS.map((date) => {
  const rows = dailyByModel.filter((r) => r.date === date)
  const requests = sum(rows, (r) => r.requests)
  return { date, requests, errors: Math.floor(requests / 40), tokens: sum(rows, (r) => r.tokens_in + r.tokens_out), cost_usd: round4(sum(rows, (r) => r.cost_usd)) }
})
const byModel = MODELS.map(([model_id, display_name]) => {
  const rows = dailyByModel.filter((r) => r.model_id === model_id)
  return { model_id, display_name, requests: sum(rows, (r) => r.requests), tokens_in: sum(rows, (r) => r.tokens_in), tokens_out: sum(rows, (r) => r.tokens_out), cost_usd: round4(sum(rows, (r) => r.cost_usd)) }
})
const requests = sum(daily, (r) => r.requests)
const tokensIn = sum(byModel, (r) => r.tokens_in)
const tokensOut = sum(byModel, (r) => r.tokens_out)

const dataRange = { first: DAYS[0], last: DAYS[DAYS.length - 1] }
export const usageFull = {
  available: true, from: dataRange.first, to: dataRange.last,
  totals: { requests, errors: sum(daily, (r) => r.errors), tokens_in: tokensIn, tokens_out: tokensOut, tokens_cache_read: Math.round(tokensIn * 0.12), cost_usd: round4(sum(daily, (r) => r.cost_usd)), avg_rpm: 3.47, avg_tpm: 2140.5 },
  daily, by_model: byModel,
  by_tier: [{ tier: 'simple', requests: 812, tokens: 402_300, cost_usd: 1.92 }, { tier: 'medium', requests: 455, tokens: 610_020, cost_usd: 4.75 }, { tier: 'complex', requests: 121, tokens: 388_400, cost_usd: 9.3 }],
  daily_by_model: dailyByModel, data_range: dataRange,
}
export const usageUnavailable = {
  available: false, from: '2026-11-11', to: '2026-12-10',
  totals: { requests: 0, errors: 0, tokens_in: 0, tokens_out: 0, tokens_cache_read: 0, cost_usd: 0, avg_rpm: 0, avg_tpm: 0 },
  daily: [], by_model: [], by_tier: [], data_range: null,
}
export const usageEmpty = {
  ...usageUnavailable, available: true,
  daily: DAYS.slice(-5).map((date) => ({ date, requests: 0, errors: 0, tokens: 0, cost_usd: 0 })), daily_by_model: [],
}
const filterOptions = {
  available: true, total: 1, page: 1, page_size: 1, items: [],
  filter_options: { models: MODELS.map(([id, name]) => ({ id, name })), tiers: ['simple', 'medium', 'complex'], keys: [{ id: 'key_prod', name: 'Production', prefix: 'mdx_prod' }, { id: 'key_dev', name: 'Development', prefix: 'mdx_dev' }] },
}

export const usageData = (usage: unknown): Fixtures => ({ 'GET /api/v1/me/usage': usage, 'GET /api/v1/me/logs': filterOptions })
