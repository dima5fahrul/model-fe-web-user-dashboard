import { messages, type UiMessage } from "./messages";
import type { Lang } from "./i18n";

export type MessageValues = Record<string, string | number>;

export function translateUi(lang: Lang, key: UiMessage, values: MessageValues = {}): string {
  const text = lang === "id" ? messages[key] : key;
  return text.replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match));
}

// Only API enum fields go through this map. Names, IDs and user content stay intact.
const enumMessages: Record<string, UiMessage> = {
  active: "Active", inactive: "Inactive", enabled: "Enabled", disabled: "Disabled",
  revoked: "Revoked", deleted: "Deleted", invited: "Invited", draft: "Draft",
  pending: "Pending", success: "Success", ok: "Success", error: "Failed", failed: "Failed",
  completed: "Completed", processing: "Processing", delivered: "Delivered",
  retrying: "Retrying", skipped: "Skipped", cancelled: "Cancelled", canceled: "Cancelled",
  trialing: "Trial", past_due: "Past due", synced: "Synced",
  user: "User", team: "Team", project: "Project", customer: "Customer",
  business_unit: "Business unit", model: "Model", provider: "Provider",
  virtual_key: "Virtual key", global: "Global", plan_tier: "Plan tier",
  daily: "Daily", monthly: "Monthly", token: "Token", cost: "Cost (USD)",
  block: "Block", notify_only: "Notify only", flag_only: "Flag only",
  budget: "Budget", error_rate: "Error rate", circuit_breaker: "Circuit breaker",
  content_policy: "Content policy", pii: "Personal data", custom_pattern: "Custom pattern",
  email: "Email", phone: "Phone number", credit_card: "Credit card", webhook: "Webhook",
  api_key: "API key", oauth: "OAuth", none: "No authentication",
  registry: "Registry", local_build: "Local build", percentage: "Percentage",
  fixed_per_1m_tokens: "Fixed per 1M tokens (USD)",
  simple: "Simple", medium: "Medium", complex: "Complex",
  "job.completed": "Job completed", "job.failed": "Job failed",
  "budget.exceeded": "Budget exceeded", "alert.triggered": "Alert triggered",
  "subscription.activated": "Subscription activated",
  custom_openai_compatible: "OpenAI compatible", openai_compatible: "OpenAI compatible",
  create: "Created item", update: "Updated item", delete: "Deleted item",
};

const providerNames: Record<string, string> = {
  openai: "OpenAI", anthropic: "Anthropic", google: "Google", aws_bedrock: "AWS Bedrock", slack: "Slack",
};

const resources: Record<string, UiMessage> = {
  routing_rules: "Routing Rules", "routing-rules": "Routing Rules", virtual_keys: "Virtual Keys", "virtual-keys": "Virtual Keys",
  billing: "Billing", providers: "Model Providers", models: "Models", budgets: "Budgets and Limits",
  pricing_overrides: "Pricing Overrides", "pricing-overrides": "Pricing Overrides", observability: "Observability",
  complexity_router: "Complexity Routing", "complexity-router": "Complexity Routing", governance: "Governance",
  mcp: "MCP Gateway", "mcp-servers": "MCP Servers", "virtual-mcps": "Virtual MCPs", webhooks: "Webhooks",
  scheduler: "Scheduler", plugins: "Plugins", prompts: "Prompt Library", skills: "Skill Library",
  settings: "Settings", guardrails: "Content Guardrails", alerting: "Alerts", users: "Users",
  teams: "Teams", customers: "Customers", projects: "Projects", roles: "Roles and Permissions",
  "business-units": "Business Units", "access-profiles": "Access Profiles",
};

export function translateEnum(lang: Lang, value: string): string {
  if (enumMessages[value]) return translateUi(lang, enumMessages[value]);
  if (providerNames[value]) return providerNames[value];
  if (resources[value]) return translateUi(lang, resources[value]);
  const [resource, permission] = value.split(".");
  if (resources[resource] && ["read", "write", "cross_unit"].includes(permission)) {
    return `${translateUi(lang, resources[resource])}: ${translateUi(lang, permission === "read" ? "Read" : permission === "write" ? "Write" : "Cross unit access")}`;
  }
  if (Object.hasOwn(messages, value)) return translateUi(lang, value as UiMessage);
  return value;
}

// Re-localize notices that are already on screen when the language changes.
export function translateUiText(lang: Lang, value: string): string {
  for (const [en, id] of Object.entries(messages)) {
    if (value === en || value === id) return lang === "id" ? id : en;
    if (!en.includes("{")) continue;
    for (const source of [en, id]) {
      const names: string[] = [];
      const pattern = source.split(/(\{\w+\})/).map((part) => {
        if (/^\{\w+\}$/.test(part)) { names.push(part.slice(1, -1)); return "(.+?)"; }
        return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      }).join("");
      const match = value.match(new RegExp(`^${pattern}$`));
      if (match) return translateUi(lang, en as UiMessage, Object.fromEntries(names.map((name, i) => [name, match[i + 1]])));
    }
  }
  return value;
}

const smartErrors: Record<string, UiMessage> = {
  ME_USAGE_INVALID_FILTER: "The API key or model filter is not valid. Reset the filters and try again.",
  ME_USAGE_UNAVAILABLE: "Usage analytics is temporarily unavailable. Try again later.",
  ME_USAGE_FAILED: "Usage analytics could not be loaded. Try again.",
  ME_USAGE_PROVIDERS_FAILED: "Provider analytics could not be loaded. Try again.",
  ME_USAGE_PERFORMANCE_FAILED: "Performance analytics could not be loaded. Try again.",
  SMART_ROUTING_ADMIN_ONLY: "Only platform administrators can manage Smart Routing.",
  SMART_NOT_FOUND: "That item no longer exists. Refresh the page and try again.",
  SMART_NAME_EXISTS: "An item with this name already exists. Use a different name.",
  SMART_MIN_TIERS: "Smart Routing needs at least three tiers. Add another tier before deleting this one.",
  SMART_CLASS_IS_DEFAULT: "This is the default class. Make another class the default first, then delete this one.",
  SMART_ROUTING_FAILED: "Something went wrong while saving. Try again.",
  SMART_INVALID_BODY: "The request could not be read. Reload the page and try again.",
  SMART_EMBEDDING_MODEL_REQUIRED: "Choose the embedding source details: the provider and model to use.",
  SMART_EMBEDDING_PROVIDER_INVALID: "The chosen provider is disabled or no longer exists. Choose another provider.",
  SMART_EMBEDDING_MODEL_NOT_FOUND: "That embedding model is not an active model of the chosen provider. Pick one from the list.",
  SMART_INVALID_CONFIDENCE: "The minimum confidence must be between 0 and 1.",
  SMART_INVALID_SESSION_WINDOW: "Enter how many hours a session keeps its highest tier (at least 1).",
  SMART_FALLBACK_TIER_INVALID: "The fallback tier no longer exists. Choose another tier.",
  SMART_EMBEDDING_FAILED: "The reference phrases could not be embedded. Check the embedding provider and its API key.",
  SMART_TEST_TEXT_REQUIRED: "Type a sample prompt to test.",
  SMART_TIER_NAME_REQUIRED: "Enter a name for the tier.",
  SMART_TIER_NAME_TOO_LONG: "The tier name can be at most 40 characters.",
  SMART_TIER_DESCRIPTION_TOO_LONG: "The description can be at most 300 characters.",
  SMART_TIER_RANK_INVALID: "The rank must be a number from 1 to 100. A higher number means a harder tier.",
  SMART_PHRASE_REQUIRED: "Enter the reference phrase.",
  SMART_PHRASE_TOO_LONG: "A reference phrase can be at most 500 characters.",
  SMART_PHRASE_EXISTS: "This phrase is already in that tier.",
  SMART_CLASS_NAME_REQUIRED: "Enter a name for the class.",
  SMART_CLASS_NAME_TOO_LONG: "The class name can be at most 40 characters.",
  SMART_CLASS_DESCRIPTION_TOO_LONG: "The description can be at most 300 characters.",
  SMART_CLASS_TIER_UNKNOWN: "One of the tiers no longer exists. Reload the page and try again.",
  SMART_CLASS_MODEL_REQUIRED: "Choose a model for every tier.",
  SMART_CLASS_MODEL_NOT_CHAT: "One of the chosen models is not a chat model (it looks like an embedding, reranker or image model). Choose a chat model.",
  SMART_CLASS_MODEL_NOT_PLATFORM: "One of the chosen models belongs to a customer provider. Classes can only use platform models.",
  SMART_CLASS_MODEL_INACTIVE: "One of the chosen models is disabled or no longer exists. Choose an active model.",
  ME_KEY_INVALID_ROUTING_MODE: "Choose a standard key or a smart key.",
  SMART_ROUTING_UNAVAILABLE: "Smart keys are not available right now. Create a standard key instead.",
  ME_KEY_SMART_CONFLICT: "Choose either a preset or your own model per tier, not both.",
  ME_KEY_SMART_TIER_UNKNOWN: "One of the tiers no longer exists. Reload the page and try again.",
  ME_KEY_SMART_MODEL_INVALID: "Choose a model for every tier from the list.",
  ME_KEY_SMART_MODEL_REQUIRED: "Choose a model for every tier.",
  ME_KEY_SMART_MODEL_NOT_GRANTED: "You do not have access to one of the chosen models. Pick one of your own models.",
  ME_KEY_SMART_MODEL_NOT_CHAT: "One of the chosen models is not a chat model. Choose a chat model.",
  ME_KEY_SMART_CLASS_UNKNOWN: "That preset no longer exists. Reload the page and choose another.",
  ME_USAGE_INVALID_RANGE: "Dates must look like YYYY-MM-DD, and the start date must not be after the end date.",
  ME_LOGS_INVALID_RANGE: "Dates must look like YYYY-MM-DD, and the start date must not be after the end date.",
  ME_LOGS_INVALID_FILTER: "One of the filters is not valid. Reset the filters and try again.",
  ME_LOGS_FORBIDDEN: "Request logs are available to customer accounts only.",
  ME_LOG_NOT_FOUND: "This request log was not found.",
  ME_LOGS_UNAVAILABLE: "Request logs are temporarily unavailable. Try again later.",
  ME_LOGS_FAILED: "The request log could not be loaded. Try again.",
  ME_SMART_FAILED: "Smart Routing could not be loaded. Try again.",
  ME_KEY_INVALID_EXPIRY: "Choose how long the key stays valid.",
  ME_KEY_INVALID_QUOTA: "Enter a credit limit above 0, or turn it off.",
  ME_KEY_INVALID_RPM: "Enter an RPM limit between 1 and 100,000, or leave it empty.",
  ME_KEY_INVALID_TPM: "Enter a TPM limit between 1 and 100,000,000, or leave it empty.",
  ME_KEY_INVALID_THRESHOLD: "The credit threshold must be from 1 to 100 and needs a credit limit.",
  ME_KEY_INVALID_MODELS: "Choose up to 50 models from your own model list.",
  ME_INVOICE_NOT_FOUND: "This invoice was not found. Only top-ups have an invoice.",
  ME_INVOICE_FAILED: "The invoice could not be opened. Try again.",
  ME_KEY_NEEDS_BALANCE: "Top up your balance before creating an API key.",
  COMPANY_INVALID_EMAIL: "Enter a valid work email.",
  COMPANY_INVALID_NAME: "Enter the company name (2 to 120 characters).",
  COMPANY_INVALID_ADDRESS: "Enter the full company address (at least 10 characters).",
  COMPANY_INVALID_PIC_NAME: "Enter the name of the person in charge.",
  COMPANY_INVALID_PIC_PHONE: "Enter a valid phone number.",
  COMPANY_INVALID_PASSWORD: "The password must be 8 to 72 characters.",
  COMPANY_EMAIL_UNAVAILABLE: "Company registration is not available yet. Contact the Modexa team.",
  COMPANY_TOO_MANY_ATTEMPTS: "Too many attempts. Try again later.",
  COMPANY_VERIFY_INVALID: "This link is invalid, expired or already used. Register again to get a new one.",
  COMPANY_EMAIL_TAKEN: "This email already has an account. Sign in instead.",
  COMPANY_REGISTER_FAILED: "The registration could not be processed. Try again.",
  ORG_NOT_FOUND: "The company was not found.",
  ORG_UNIT_NOT_FOUND: "This unit was not found. Reload the page.",
  ORG_UNIT_DUPLICATE: "A unit with this name already exists here.",
  ORG_UNIT_LIMIT: "The structure has reached its maximum size.",
  ORG_UNIT_TOO_DEEP: "A department cannot have units below it.",
  ORG_UNIT_IN_USE: "Delete the units below it and revoke its keys first.",
  ORG_UNIT_NAME_INVALID: "Enter a name of 1 to 80 characters.",
  ORG_SUSPENDED: "This company account is suspended.",
  ORG_KEY_NEEDS_BALANCE: "The company balance is empty. Top up first.",
  ORG_KEY_LIMIT_REACHED: "The maximum number of active keys is reached. Revoke one first.",
  ORG_TOPUP_INVALID_AMOUNT: "Choose an amount between 1 and 100,000 USD.",
  ORG_ADJUST_INVALID_AMOUNT: "Enter an amount other than zero, at most 1,000,000 USD.",
  ORG_ADJUST_REFERENCE_REQUIRED: "Enter the transfer or invoice reference.",
  ORG_ADJUST_BELOW_ZERO: "The balance cannot go below zero.",
  ORG_FAILED: "The company data could not be processed. Try again.",
  ME_KEY_USE_COMPANY: "Create company API keys from the Company Management menu.",
  ME_BILLING_COMPANY: "This account uses the company balance. Reload the page and top up again.",
  USER_BALANCE_COMPANY: "This user owns a company. Change the balance on the Companies page.",
  ME_PROFILE_NAME_INVALID: "Enter a name of 2 to 80 characters.",
  ME_PROFILE_UPDATE_FAILED: "The profile could not be saved. Try again.",
  VIRTUAL_KEY_RPM_EXCEEDED: "This key reached its requests-per-minute limit. Wait a moment and try again.",
  VIRTUAL_KEY_TPM_EXCEEDED: "This key reached its tokens-per-minute limit. Wait a moment and try again.",
  MODEL_NOT_ALLOWED: "This key is not allowed to use that model. Add it to the key's supported models.",
  ME_KEY_INVALID_IP: "One of the IP addresses is not valid. Use an IP like 203.0.113.5 or a range like 203.0.113.0/24.",
  VIRTUAL_KEY_EXPIRED: "This key has expired. Create a new key.",
  VIRTUAL_KEY_IP_NOT_ALLOWED: "This key cannot be used from your IP address.",
  VIRTUAL_KEY_QUOTA_EXCEEDED: "This key has used up its quota. Raise the quota or create a new key.",
  ME_KEY_UPDATE_FAILED: "The setup could not be saved. Try again.",
  INSUFFICIENT_BALANCE: "Your balance is empty. Add credit to keep using the API.",
  ME_TOPUP_INVALID_AMOUNT: "Choose a top-up amount within the allowed range.",
  BILLING_PROVIDER_NOT_CONFIGURED: "Online payment is not available yet. Ask your administrator to add credit.",
  USER_BALANCE_INVALID_AMOUNT: "Enter an amount other than zero.",
  USER_NOT_FOUND: "This user was not found.",
  KEY_NOT_FOUND: "This smart key was not found or is no longer active.",
  SMART_ROUTING_DISABLED: "Smart Routing is turned off by your administrator. Pick a specific model instead.",
  SMART_ROUTING_NO_MODEL: "None of the Smart Routing models are available right now. Pick a specific model, or ask your administrator.",
};

export function translateApiError(lang: Lang, code: string): string | null {
  if (!/^[A-Z][A-Z0-9_]+$/.test(code)) return null;
  if (smartErrors[code]) return `${translateUi(lang, smartErrors[code])} (${code})`;
  let message: UiMessage = "Request failed. Try again.";
  if (code === "TEAM_HAS_ACTIVE_VIRTUAL_KEYS") return translateUi(lang, "Move or revoke this team's active virtual keys first.");
  if (/INVALID_CREDENTIAL|LOGIN_FAILED/.test(code)) message = "Email or password is incorrect.";
  else if (/INVIT|ACTIVAT/.test(code)) message = "Invitation is invalid or expired.";
  else if (/AUTH_|TOKEN_EXPIRED/.test(code)) message = "Session expired. Sign in again.";
  else if (/DENIED|FORBIDDEN/.test(code)) message = "You do not have access to this action.";
  else if (/NOT_FOUND/.test(code)) message = "This item is no longer available.";
  else if (/CONFLICT|DUPLICATE|IN_USE|ALREADY/.test(code)) message = "This item already exists or is in use.";
  else if (/INVALID|REQUIRED|VALIDATION/.test(code)) message = "Check the form and try again.";
  else if (/UNAVAILABLE|NOT_CONFIGURED|INTERNAL|CLICKHOUSE|ANALYTICS/.test(code)) message = "The service is unavailable. Try again later.";
  return `${translateUi(lang, message)} (${code})`;
}
