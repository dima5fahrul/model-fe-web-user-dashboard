// Pure rules of the sign-in and registration forms.
import type { Lang } from "../../../shared/i18n/i18n";

export interface CompanyRegisterInput {
  email: string;
  company_name: string;
  address: string;
  pic_name: string;
  pic_phone: string;
}

export const emptyCompanyForm: CompanyRegisterInput = { email: "", company_name: "", address: "", pic_name: "", pic_phone: "" };

export type RegisterTab = "individual" | "company";

// The emailed company link carries its token in the fragment: /register#verify=...
export function verifyTokenFromHash(hash: string): string | null {
  return new URLSearchParams(hash.replace(/^#/, "")).get("verify");
}

export function initialRegisterTab(type: string | null): RegisterTab {
  return type === "company" ? "company" : "individual";
}

// The gateway mails the confirmation link in Indonesian or English only.
export function mailLang(lang: Lang): "id" | "en" {
  return lang.startsWith("en") ? "en" : "id";
}
