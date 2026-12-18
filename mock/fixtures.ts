// Data for `npm run dev:mock`: the visual harness fixtures merged into one table per persona,
// so every page of the portal has something to show without a gateway.
import type { Fixtures } from '../tests/visual/mockApi.ts'
import { memberBilling, ownerBilling } from '../tests/visual/billingFixtures.ts'
import { companyData } from '../tests/visual/companyFixtures.ts'
import { dashboardMember } from '../tests/visual/dashboardFixtures.ts'
import { keysCreated } from '../tests/visual/keysFixtures.ts'
import { promptsData, skillsData } from '../tests/visual/libraryFixtures.ts'
import { modelsData } from '../tests/visual/modelsFixtures.ts'
import { playgroundReply } from '../tests/visual/playgroundFixtures.ts'
import { smartFull } from '../tests/visual/smartFixtures.ts'
import { logsFilteredData, performanceFull, providersFull, usageData, usageFull, usageTabData } from '../tests/visual/usageFixtures.ts'

export type MockPersona = 'owner' | 'member'

// Keys from the API keys page and the Smart Routing page together, so both pages show their states.
function allKeys(): unknown[] {
  const seen = new Set<string>()
  const merged = [...(keysCreated['GET /api/v1/me/keys'] as { id: string }[]), ...(smartFull['GET /api/v1/me/keys'] as { id: string }[])]
  return merged.filter((k) => !seen.has(k.id) && seen.add(k.id))
}

// personaRows: tests/visual/fixtures/<persona>.json (read with node:fs by plugin.ts, bundled by
// mock/browser/install.ts), so this file runs in both the dev server and the mock build.
export function fixturesFor(persona: MockPersona, personaRows: Fixtures): Fixtures {
  const shared: Fixtures = {
    ...usageData(usageFull),
    ...usageTabData('providers', providersFull),
    ...usageTabData('performance', performanceFull),
    ...logsFilteredData,
    ...smartFull,
    ...promptsData,
    ...skillsData,
    ...playgroundReply,
    ...memberBilling,
    ...keysCreated,
    ...dashboardMember,
    ...modelsData,
    'GET /api/v1/me/keys': allKeys(),
  }
  const org: Fixtures = persona === 'owner' ? { ...ownerBilling, ...companyData } : {}
  return { ...shared, ...org, ...personaRows }
}
