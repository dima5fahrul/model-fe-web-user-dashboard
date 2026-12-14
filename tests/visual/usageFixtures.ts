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

// Provider and Performance tabs: four providers, the 20 days and the nine models above.
const PROVIDERS = [['prv_openai', 'OpenAI'], ['prv_anthropic', 'Anthropic'], ['prv_google', 'Google'], ['prv_together', 'Together AI']] as const
export const providersFull = {
  available: true, from: dataRange.first, to: dataRange.last, primary_provider: 'OpenAI', provider_count: PROVIDERS.length, avg_success_rate: 97.4,
  fastest_provider: { name: 'Google', avg_latency_ms: 642 },
  providers: PROVIDERS.map(([provider_id, name], i) => ({
    provider_id, name, requests: 1200 - i * 260, success_rate: 99.1 - i * 1.3, errors: 4 + i * 6,
    avg_latency_ms: [812, 1430, 642, 2210][i], p95_latency_ms: [1900, 3120, 1500, 4800][i], avg_throughput_tps: i === 3 ? null : 58.4 - i * 9.2,
    tokens_in: 480_000 - i * 90_000, tokens_out: 210_000 - i * 40_000, cost_usd: round4(18.5 - i * 4.1),
    models: i === 3 ? [] : MODELS.filter((_, m) => m % 3 === i).map(([, n]) => n),
  })),
}
export const performanceFull = {
  available: true, from: dataRange.first, to: dataRange.last, avg_latency_ms: 1180, avg_ttft_ms: 412, avg_throughput_tps: 46.8,
  fastest: { model_id: 'mdl_mini', display_name: 'GPT-4o mini', avg_latency_ms: 520 },
  slowest: { model_id: 'mdl_llama', display_name: 'Llama 3.3 70B', avg_latency_ms: 2450 },
  highest_throughput: { model_id: 'mdl_gemini', display_name: 'Gemini 2.5 Pro', tps: 88.2 },
  lowest_throughput: { model_id: 'mdl_qwen', display_name: 'Qwen 2.5 72B', tps: 21.6 },
  by_model: MODELS.map(([model_id, display_name], m) => ({
    model_id, display_name, requests: byModel[m].requests, avg_latency_ms: 500 + m * 230, p50_latency_ms: 420 + m * 200, p95_latency_ms: m === 8 ? null : 1300 + m * 410,
    avg_ttft_ms: m % 4 === 3 ? null : 180 + m * 60, avg_throughput_tps: m === 5 ? null : 30 + ((m * 17) % 50),
  })),
  // One null day leaves a gap in the latency lines.
  daily: DAYS.map((date, d) => ({ date, requests: daily[d].requests, avg_latency_ms: d === 6 ? null : 900 + ((d * 137) % 600), p95_latency_ms: d === 6 ? null : 2000 + ((d * 211) % 1500), avg_throughput_tps: 35 + ((d * 13) % 25) })),
}
export const usageTabData = (path: 'providers' | 'performance', data: unknown): Fixtures => ({ [`GET /api/v1/me/usage/${path}`]: data, 'GET /api/v1/me/usage': usageFull, 'GET /api/v1/me/logs': filterOptions })

// Logs tab: 20 of 57 rows on the first page; detail of the first row.
const STATUSES = ['success', 'success', 'success', 'error'] as const
const logItem = (i: number) => {
  const [model_id, model_name] = MODELS[i % MODELS.length]
  const key = i % 3 === 2 ? null : filterOptions.filter_options.keys[i % 2]
  const status = STATUSES[i % 4]
  return {
    id: `log_${String(i + 1).padStart(3, '0')}`, created_at: new Date(Date.UTC(2026, 11, 9, 23 - (i % 24), (i * 7) % 60, (i * 13) % 60)).toISOString(),
    key_id: key?.id ?? null, key_name: key?.name ?? null, key_prefix: key?.prefix ?? null, model_id, model_name,
    requested_model: i % 5 === 0 ? 'auto' : model_id, tier: i % 5 === 0 ? ['simple', 'medium', 'complex'][i % 3] : null, routing_mode: i % 5 === 0 ? 'smart' : 'direct',
    prompt_preview: i % 6 === 1 ? 'Tolong ringkas dokumen kontrak berikut ini menjadi poin-poin utama, sertakan tanggal penting, pihak yang terlibat, dan kewajiban masing-masing pihak secara rinci.' : `Pertanyaan nomor ${i + 1} tentang laporan penjualan`,
    tokens_in: 120 + i * 37, tokens_out: status === 'error' ? 0 : 60 + i * 21, tokens_cache_read: i % 4 === 1 ? 64 : 0, cost_usd: round4(0.0012 + i * 0.00037),
    stream: i % 2 === 0, protocol: i % 3 === 1 ? 'anthropic' : 'openai', latency_ms: 340 + i * 97, ttft_ms: i % 2 === 0 ? 120 + i * 9 : null,
    throughput_tps: status === 'error' ? null : 22.5 + (i % 7) * 4.3, finish_reason: status === 'error' ? null : i % 7 === 3 ? 'length' : 'stop',
    status, error_code: status === 'error' ? 'UPSTREAM_TIMEOUT' : null,
  }
}
export const logsPage = { available: true, total: 57, page: 1, page_size: 20, items: Array.from({ length: 20 }, (_, i) => logItem(i)), filter_options: filterOptions.filter_options }
export const logDetail = { ...logItem(0), prompt: 'Ringkas laporan penjualan bulan November.\nSertakan tiga poin utama.', response: '' }
export const logsData: Fixtures = {
  'GET /api/v1/me/usage': usageFull,
  'GET /api/v1/me/logs': logsPage,
  [`GET /api/v1/me/logs/${logDetail.id}`]: logDetail,
}

// Filtered: Status = Failed, then a search; each step is its own request.
const LOGS_QS = `from=${dataRange.first}&to=${dataRange.last}&page=1&page_size=20`
const failed = logsPage.items.filter((r) => r.status === 'error')
export const logsFilteredData: Fixtures = {
  ...logsData,
  [`GET /api/v1/me/logs?${LOGS_QS}&status=error`]: { ...logsPage, total: failed.length, items: failed },
  [`GET /api/v1/me/logs?${LOGS_QS}&status=error&q=laporan`]: { ...logsPage, total: 2, items: failed.slice(0, 2) },
}
