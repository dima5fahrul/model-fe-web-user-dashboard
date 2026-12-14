// Translated name of a unit kind (P:HierarchyTab useKindName).
import type { OrgUnit } from "../../../shared/domain/org";
import { locale } from "../../../shared/i18n/locale.svelte";

export const kindName = (kind: OrgUnit["kind"] | "company"): string =>
  kind === "company" ? locale.ui("Company") : kind === "business_unit" ? locale.ui("Business unit") : kind === "division" ? locale.ui("Division") : locale.ui("Department");
