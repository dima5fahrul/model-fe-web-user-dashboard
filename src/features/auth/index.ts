// Public surface of the auth feature. Pages are not exported: src/app/routes.ts imports them lazily.
export { activate, login, registerCompany, verifyCompany } from "./data/authRepository";
export type { CompanyRegisterInput } from "./domain/auth";
