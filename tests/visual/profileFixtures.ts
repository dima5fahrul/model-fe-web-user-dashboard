import type { Fixtures } from './mockApi.ts'

// Profile (/me/profile): the member (fixtures/member.json) renames themself. The GET after the PATCH
// answers the new name; the case's `act` registers it, since fixtures are fixed per case.
export const renamedProfile = { id: 'usr_member', email: 'member@acme.test', name: 'Mina Baru', customer_id: 'cus_acme', customer_name: 'Acme Corp', is_platform_admin: false, organization: null }
export const profileSaved: Fixtures = { 'PATCH /api/v1/me/profile': renamedProfile }
