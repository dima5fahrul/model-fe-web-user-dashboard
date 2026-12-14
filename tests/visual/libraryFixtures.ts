import type { Fixtures } from './mockApi.ts'

// Prompts and skills libraries (/me/prompts, /me/skills): platform and workspace entries, with and
// without descriptions and tags, enough prompts for a second page (20 per page).
const TOPICS = ['Code review', 'Summarize meeting', 'Write release notes', 'SQL helper', 'Translate to Indonesian', 'Bug triage'] as const
const TAGS = [['engineering', 'quality'], ['writing'], [], ['data', 'sql', 'analytics'], ['language'], ['support', 'engineering']] as const

const prompts = Array.from({ length: 23 }, (_, i) => ({
  id: `p_${i}`,
  name: i === 4 ? 'Long prompt name for a very detailed customer support escalation summary' : `${TOPICS[i % TOPICS.length]} ${Math.floor(i / TOPICS.length) + 1}`,
  description: i % 5 === 2 ? '' : `Ready-made prompt number ${i + 1} for ${TOPICS[i % TOPICS.length].toLowerCase()}.`,
  tags: [...TAGS[i % TAGS.length]],
  scope: i % 3 === 0 ? 'customer' : 'platform',
  version_number: (i % 4) + 1,
  content: `Prompt ${i + 1}`,
  updated_at: `2026-1${i % 2}-0${(i % 9) + 1}T08:00:00Z`,
}))

const promptDetail = {
  ...prompts[0],
  content: 'You are a senior engineer.\nReview the following diff for {{language}} and list issues by severity.\n\n{{diff}}',
  variables: ['language', 'diff'],
  versions: [
    { id: 'pv_3', version_number: 1, content: 'Review this diff.', created_at: '2026-10-01T08:00:00Z' },
    { id: 'pv_2', version_number: 2, content: 'Review this diff and list issues.', created_at: '2026-11-03T08:00:00Z' },
  ],
  source_url: 'https://github.com/example/prompts/blob/main/review.md',
  license: 'MIT',
  author: 'Example Team',
}

const skills = [
  { id: 's_0', name: 'Web Search', description: 'Search the web and cite sources.', tags: ['research'], scope: 'platform', version_number: 3, content: '# Web Search', updated_at: '2026-11-20T08:00:00Z' },
  { id: 's_1', name: 'PDF Reader', description: '', tags: ['documents', 'pdf'], scope: 'customer', version_number: 1, content: '# PDF', updated_at: '2026-12-01T08:00:00Z' },
  { id: 's_2', name: 'Spreadsheet Analyst', description: 'Load CSV or XLSX files and answer questions about them.', tags: [], scope: 'platform', version_number: 2, content: '# Sheets', updated_at: '2026-10-15T08:00:00Z' },
]

export const promptsData: Fixtures = { 'GET /api/v1/me/prompts': prompts, 'GET /api/v1/me/prompts/p_0': promptDetail }
export const skillsData: Fixtures = { 'GET /api/v1/me/skills': skills }
export const skillsEmpty: Fixtures = { 'GET /api/v1/me/skills': [] }
