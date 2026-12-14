// Auth endpoints of the gateway (no token needed).
import { apiPost } from "../../../shared/data/apiClient";
import type { CompanyRegisterInput } from "../domain/auth";

interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export async function login(email: string, password: string, remember = true): Promise<{ token: string }> {
  const res = await apiPost<LoginResponse>("/api/v1/auth/login", { email, password, remember });
  return { token: res.access_token };
}

export function activate(token: string, password: string): Promise<{ email: string }> {
  return apiPost<{ email: string }>("/api/v1/auth/activate", { token, password });
}

export function registerCompany(input: CompanyRegisterInput & { lang: "id" | "en" }): Promise<unknown> {
  return apiPost("/api/v1/auth/company/register", input);
}

export function verifyCompany(token: string, password: string): Promise<{ email: string }> {
  return apiPost<{ email: string }>("/api/v1/auth/company/verify", { token, password });
}
