import { describe, expect, it } from "vitest";
import { unitPath, unitTree, type OrgUnit } from "./org";

describe("org", () => {
  const units: OrgUnit[] = [
    { id: "d", parent_id: "v", kind: "department", name: "Dept", active_keys: 0 },
    { id: "v", parent_id: "bu", kind: "division", name: "Div", active_keys: 0 },
    { id: "bu", parent_id: null, kind: "business_unit", name: "BU", active_keys: 0 },
  ];
  it("builds tree and path", () => {
    expect(unitTree(units).map((x) => [x.unit.id, x.depth])).toEqual([["bu", 0], ["v", 1], ["d", 2]]);
    expect(unitPath(units, "d")).toBe("BU / Div / Dept");
    expect(unitPath(units, null)).toBe("");
  });
});
