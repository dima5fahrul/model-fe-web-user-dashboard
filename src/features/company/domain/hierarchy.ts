// Pure helpers of the company structure (P:HierarchyTab).
import type { OrgUnit } from "../../../shared/domain/org";

// Chart zoom steps in percent.
export const ZOOMS = [50, 60, 70, 80, 90, 100, 110, 125];

// The next zoom step in a direction, clamped to the ends.
export const stepZoom = (zoom: number, dir: 1 | -1): number =>
  ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, ZOOMS.indexOf(zoom) + dir))]!;

// Up to two initials of a name, for the avatar.
export const initials = (name: string): string =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

// Short code of a unit; undefined is the company itself.
export const unitCode = (u: OrgUnit | undefined): "ORG" | "BU" | "DIV" | "DEP" =>
  u === undefined ? "ORG" : u.kind === "business_unit" ? "BU" : u.kind === "division" ? "DIV" : "DEP";

// Kind of a new unit under a parent (null: the company).
export const childKind = (parent: OrgUnit | null): OrgUnit["kind"] =>
  parent === null ? "business_unit" : parent.kind === "business_unit" ? "division" : "department";

// Adds a key when missing, removes it when present.
export function flip(set: Set<string>, key: string): Set<string> {
  const next = new Set(set);
  if (!next.delete(key)) next.add(key);
  return next;
}

// Children of a unit (undefined: the top level).
export const childrenOf = (units: OrgUnit[], id: string | undefined): OrgUnit[] => units.filter((u) => u.parent_id === (id ?? null));
