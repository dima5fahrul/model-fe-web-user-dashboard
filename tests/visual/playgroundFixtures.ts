import type { Fixtures } from './mockApi.ts'
import { sse } from './mockApi.ts'
import { billingMe } from './billingFixtures.ts'
import { modelsData } from './modelsFixtures.ts'

// Playground (/me/chat): the member's config (Smart Routing on, so "auto" is the default model),
// the catalog (embedding and image models are filtered out by the page) and a balance with credit.
const catalog = [
  ...(modelsData['GET /api/v1/me/models'] as unknown[]),
  { id: 'm_embed', external_model_id: 'text-embedding-3-small', display_name: 'Embedding small', context_window: null, input_price_per_1m_tokens: 0.02, output_price_per_1m_tokens: null, budgets: [] },
]
export const playgroundData: Fixtures = { 'GET /api/v1/me/models': catalog, 'GET /api/v1/me/billing': billingMe }

export const REPLY = 'Tentu! Berikut tiga ide judul untuk artikel Anda.'
// One streamed answer cut into pieces, a non-JSON keep-alive line, then [DONE]; Smart Routing picked the model.
const pieces = ['Tentu! ', 'Berikut tiga ide ', 'judul untuk artikel Anda.']
const stream = [
  ...pieces.map((p) => `data: ${JSON.stringify({ choices: [{ delta: { content: p } }] })}\n`),
  ': keep-alive\n',
  'data: [DONE]\n',
].join('')
export const playgroundReply: Fixtures = {
  ...playgroundData,
  'POST /api/v1/me/chat': sse(stream, { 'X-Modexa-Routed-Model': 'gpt-4o-v1', 'X-Modexa-Routed-Tier': 'light' }),
}
