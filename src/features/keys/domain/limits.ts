// Key limits and key state (pure part of P:SmartKeyBits), shared by the API keys page, Smart Routing
// and the company page.
import type { MeKey } from "../../../shared/domain/me";
import type { UiMessage } from "../../../shared/i18n/messages";
import type { MessageValues } from "../../../shared/i18n/uiLocale";

export type Expiry = "never" | "1h" | "1d" | "30d";
// Every limit except expiry and IPs is optional: its switch is off until the user turns it on.
export interface LimitsDraft {
  expiry: Expiry | "keep";
  limitsOn: boolean; // master switch: off hides every limit below and sends none
  quotaOn: boolean; quota: string;
  rpmOn: boolean; rpm: string;
  thrOn: boolean; thr: string;
  tpmOn: boolean; tpm: string;
  modelsOn: boolean; models: string[];
  ips: string;
}
export const emptyLimits: LimitsDraft = {
  expiry: "never", limitsOn: false, quotaOn: false, quota: "", rpmOn: false, rpm: "", thrOn: false, thr: "80", tpmOn: false, tpm: "", modelsOn: false, models: [], ips: "",
};
export const MAX_IPS = 20;
export const MAX_MODELS = 50;

export const parseIps = (text: string): string[] => text.split(/[\n,]+/).map((v) => v.trim()).filter(Boolean);

export function limitsDraftFor(k: MeKey): LimitsDraft {
  return {
    expiry: "keep",
    limitsOn: k.quota_usd != null || k.rpm_limit != null || k.tpm_limit != null || (k.allowed_models ?? []).length > 0 || (k.ip_allowlist ?? []).length > 0,
    quotaOn: k.quota_usd != null, quota: k.quota_usd == null ? "" : String(k.quota_usd),
    rpmOn: k.rpm_limit != null, rpm: k.rpm_limit == null ? "" : String(k.rpm_limit),
    thrOn: k.credit_threshold_pct != null, thr: k.credit_threshold_pct == null ? "80" : String(k.credit_threshold_pct),
    tpmOn: k.tpm_limit != null, tpm: k.tpm_limit == null ? "" : String(k.tpm_limit),
    modelsOn: (k.allowed_models ?? []).length > 0, models: k.allowed_models ?? [],
    ips: (k.ip_allowlist ?? []).join("\n"),
  };
}

// Body fields for POST /me/keys and PATCH /me/keys/:id/limits. "keep" leaves the expiry out.
// A switch that is off sends null (or an empty list), which clears the limit on the server.
export function limitsPayload(d: LimitsDraft) {
  if (!d.limitsOn) {
    return { ...(d.expiry === "keep" ? {} : { expires_in: d.expiry }), quota_usd: null, rpm_limit: null, credit_threshold_pct: null, tpm_limit: null, allowed_models: [] as string[], ip_allowlist: [] as string[] };
  }
  return {
    ...(d.expiry === "keep" ? {} : { expires_in: d.expiry }),
    quota_usd: d.quotaOn ? Number(d.quota) : null,
    rpm_limit: d.rpmOn ? Number(d.rpm) : null,
    credit_threshold_pct: d.quotaOn && d.thrOn ? Number(d.thr) : null,
    tpm_limit: d.tpmOn ? Number(d.tpm) : null,
    allowed_models: d.modelsOn ? d.models : [],
    ip_allowlist: parseIps(d.ips),
  };
}

export type KeyState = "active" | "revoked" | "expired" | "quota";
export function keyState(k: MeKey, now = Date.now()): KeyState {
  if (k.status !== "active") return "revoked";
  if (k.expires_at && new Date(k.expires_at).getTime() <= now) return "expired";
  if (k.quota_usd != null && (k.quota_spent_usd ?? 0) >= k.quota_usd) return "quota";
  return "active";
}

// True once spending has reached the key's credit threshold (a share of its credit limit).
export function creditWarning(k: MeKey): boolean {
  return k.quota_usd != null && k.credit_threshold_pct != null && k.quota_usd > 0 && ((k.quota_spent_usd ?? 0) / k.quota_usd) * 100 >= k.credit_threshold_pct;
}

const isWhole = (v: string, max: number) => /^\d+$/.test(v.trim()) && Number(v) >= 1 && Number(v) <= max;

export interface LimitsProblem { message: UiMessage; values?: MessageValues }

// First problem with the draft (P:useLimitsCheck), untranslated; null when it can be sent.
export function limitsProblem(d: LimitsDraft): LimitsProblem | null {
  if (!d.limitsOn) return null;
  if (d.quotaOn && !(Number(d.quota) > 0)) return { message: "Enter a credit limit above 0, or turn it off." };
  if (d.rpmOn && !isWhole(d.rpm, 100_000)) return { message: "Enter an RPM limit from 1 to 100,000, or turn it off." };
  if (d.tpmOn && !isWhole(d.tpm, 100_000_000)) return { message: "Enter a TPM limit from 1 to 100,000,000, or turn it off." };
  if (d.quotaOn && d.thrOn && !isWhole(d.thr, 100)) return { message: "Enter a credit threshold from 1 to 100, or turn it off." };
  if (d.modelsOn && d.models.length === 0) return { message: "Choose at least one model, or turn Supported models off." };
  if (d.modelsOn && d.models.length > MAX_MODELS) return { message: "You can choose up to {count} models.", values: { count: MAX_MODELS } };
  if (parseIps(d.ips).length > MAX_IPS) return { message: "You can add up to {count} IP addresses.", values: { count: MAX_IPS } };
  return null;
}
