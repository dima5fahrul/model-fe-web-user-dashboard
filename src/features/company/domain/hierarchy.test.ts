import { describe, expect, it } from "vitest";
import type { OrgUnit } from "../../../shared/domain/org";
import { childKind, childrenOf, flip, initials, stepZoom, unitCode, ZOOMS } from "./hierarchy";

const unit = (id: string, kind: OrgUnit["kind"], parent_id: string | null = null): OrgUnit => ({ id, kind, parent_id, name: id, active_keys: 0 });

describe("hierarchy", () => {
  it("initials", () => {
    expect(initials("Divisi  Riset Data")).toBe("DR");
    expect(initials("acme")).toBe("A");
    expect(initials("  ")).toBe("");
  });
  it("unitCode", () => {
    expect(unitCode(undefined)).toBe("ORG");
    expect(unitCode(unit("a", "business_unit"))).toBe("BU");
    expect(unitCode(unit("a", "division"))).toBe("DIV");
    expect(unitCode(unit("a", "department"))).toBe("DEP");
  });
  it("childKind", () => {
    expect(childKind(null)).toBe("business_unit");
    expect(childKind(unit("a", "business_unit"))).toBe("division");
    expect(childKind(unit("a", "division"))).toBe("department");
  });
  it("stepZoom clamps to the ends", () => {
    expect(ZOOMS).toEqual([50, 60, 70, 80, 90, 100, 110, 125]);
    expect(stepZoom(90, 1)).toBe(100);
    expect(stepZoom(50, -1)).toBe(50);
    expect(stepZoom(125, 1)).toBe(125);
  });
  it("flip and childrenOf", () => {
    expect([...flip(new Set(["a"]), "a")]).toEqual([]);
    expect([...flip(new Set(), "b")]).toEqual(["b"]);
    const list = [unit("bu", "business_unit"), unit("div", "division", "bu")];
    expect(childrenOf(list, undefined).map((u) => u.id)).toEqual(["bu"]);
    expect(childrenOf(list, "bu").map((u) => u.id)).toEqual(["div"]);
  });
});
