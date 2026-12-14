import type { MeKey } from "./me";

// Types of the company API (gateway /api/v1/org/:orgId).
export interface OrgInfo {
  id: string; name: string; address: string; pic_name: string; pic_phone: string; balance_usd: number;
  status: "active" | "suspended"; created_at: string; active_keys: number; spent_usd: number; owner_email: string;
}
export interface OrgOverview { organization: OrgInfo; demo_topup: boolean; min_topup_usd: number; max_topup_usd: number }
export interface OrgUnit { id: string; parent_id: string | null; kind: "business_unit" | "division" | "department"; name: string; active_keys: number }
export type OrgKey = MeKey & { org_unit_id?: string };
// Units in tree order (parents before their children) with their depth.
export function unitTree(units: OrgUnit[]): { unit: OrgUnit; depth: number }[] {
  const out: { unit: OrgUnit; depth: number }[] = [];
  const walk = (parent: string | null, depth: number) => {
    for (const u of units.filter((x) => x.parent_id === parent)) {
      out.push({ unit: u, depth });
      walk(u.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

// "Business unit / Division / Department" of one unit.
export function unitPath(units: OrgUnit[], id: string | null | undefined): string {
  const names: string[] = [];
  let cur = units.find((u) => u.id === id);
  while (cur) {
    names.unshift(cur.name);
    const parent: string | null = cur.parent_id;
    cur = units.find((u) => u.id === parent);
  }
  return names.join(" / ");
}
